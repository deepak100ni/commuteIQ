import { useEffect, useRef, useState } from 'react';
import { withPortalAppParam } from './portalRouting';

const ChatBubbleIcon = () => (
  <svg aria-hidden="true" viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 8.7 8.7 0 0 1-3.5-.8L3 21l1.8-5.1A8.2 8.2 0 0 1 3 10.5a8.4 8.4 0 0 1 9-8.4 8.4 8.4 0 0 1 9 9.4Z" />
    <path d="M8 10h8" />
    <path d="M8 14h5" />
  </svg>
);

const CloseIcon = () => (
  <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round">
    <path d="M18 6 6 18" />
    <path d="m6 6 12 12" />
  </svg>
);

const LightbulbIcon = () => (
  <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9 18h6" />
    <path d="M10 22h4" />
    <path d="M12 2a7 7 0 0 0-4 12.7c.7.5 1 1.3 1 2.1V17h6v-.2c0-.8.4-1.6 1-2.1A7 7 0 0 0 12 2Z" />
  </svg>
);

const SendIcon = () => (
  <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="m22 2-7 20-4-9-9-4Z" />
    <path d="M22 2 11 13" />
  </svg>
);

const BotIcon = () => (
  <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect width="14" height="12" x="5" y="8" rx="3" />
    <path d="M12 4v4" />
    <path d="M8 13h.01" />
    <path d="M16 13h.01" />
    <path d="M10 17h4" />
  </svg>
);

const UserIcon = () => (
  <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M19 21a7 7 0 0 0-14 0" />
    <circle cx="12" cy="7" r="4" />
  </svg>
);

function ChatBox({ commuteData }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const messagesEndRef = useRef(null);
  const routeSignatureRef = useRef('');

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    if (commuteData) {
      const routeSignature = `${commuteData.origin}|${commuteData.destination}|${commuteData.departureTime}`;
      const initialMessage = {
        type: 'bot',
        text: `${commuteData.live?.headline || `Your best route is ${commuteData.bestRoute?.name} with an ETA of ${commuteData.bestRoute?.etaMinutes} minutes.`} ${commuteData.alerts?.[0] || 'How can I help?'}`
      };
      setMessages(prev => {
        if (routeSignatureRef.current !== routeSignature) return [initialMessage];
        return prev.length > 0 ? prev : [initialMessage];
      });
      routeSignatureRef.current = routeSignature;
    }
  }, [commuteData]);

  const getSuggestions = () => {
    if (!commuteData) return [];

    const suggestions = [];

    if (commuteData.bestRoute?.congestionLevel === 'High') {
      suggestions.push('Consider leaving earlier to avoid peak traffic');
    }

    if (commuteData.weatherForecast?.combined?.delayImpactMinutes > 10) {
      suggestions.push('Heavy weather expected - add extra buffer time');
    }

    if (commuteData.recommendedRoutes?.length > 1) {
      const alternate = commuteData.recommendedRoutes[1];
      if (alternate.etaMinutes < commuteData.bestRoute?.etaMinutes + 10) {
        suggestions.push(`${alternate.name} is only ${alternate.etaMinutes} min - a good alternative`);
      }
    }

    if (commuteData.bestRoute?.weatherImpactMinutes > 5) {
      suggestions.push(`Weather adds ~${commuteData.bestRoute?.weatherImpactMinutes} min to your commute`);
    }

    return suggestions;
  };

  const handleSendMessage = async e => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMessage = { type: 'user', text: input };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      const history = messages
        .filter(msg => msg.type === 'user' || msg.type === 'bot')
        .slice(-8)
        .map(msg => ({
          role: msg.type === 'user' ? 'user' : 'assistant',
          content: msg.text
        }));

      const response = await fetch(withPortalAppParam('/api/chat'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: input,
          history,
          context: {
            origin: commuteData?.origin,
            destination: commuteData?.destination,
            departureTime: commuteData?.departureTime,
            bestRoute: commuteData?.bestRoute,
            recommendedRoutes: commuteData?.recommendedRoutes,
            weather: commuteData?.weatherForecast?.combined,
            alerts: commuteData?.alerts
          }
        })
      });

      if (!response.ok) throw new Error('Failed to get response');
      const data = await response.json();

      const botMessage = { type: 'bot', text: data.response };
      setMessages(prev => [...prev, botMessage]);

      if (data.suggestions && data.suggestions.length > 0) {
        const suggestionMessage = {
          type: 'suggestion',
          suggestions: data.suggestions
        };
        setMessages(prev => [...prev, suggestionMessage]);
      }
    } catch {
      const errorMessage = { type: 'bot', text: 'Sorry, I could not process that. Try asking about your route or weather.' };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const suggestions = getSuggestions();

  return (
    <>
      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="Open smart commute assistant"
          title="Open smart commute assistant"
          className="chat-launcher fixed bottom-6 right-6 z-[60] flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-cyan-500 to-blue-500 text-white shadow-lg transition hover:scale-110"
        >
          <ChatBubbleIcon />
        </button>
      )}

      {isOpen && (
        <div className="chat-panel fixed bottom-4 right-4 z-[70] flex w-[calc(100vw-2rem)] max-w-md flex-col rounded-3xl border border-slate-700 bg-slate-900 shadow-2xl sm:bottom-6 sm:right-6">
          <div className="chat-header flex items-center justify-between gap-4 rounded-t-3xl bg-gradient-to-r from-cyan-500 to-blue-500 px-6 py-4 text-white">
            <div className="chat-header-copy flex min-w-0 items-center gap-3">
              <span className="chat-header-icon">
                <ChatBubbleIcon />
              </span>
              <div className="min-w-0">
                <h3 className="text-lg font-bold">Smart Commute Assistant</h3>
                <p className="text-xs opacity-90">Ask about your route, weather, or traffic</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Close smart commute assistant"
              title="Close"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white/80 transition hover:bg-white/15 hover:text-white"
            >
              <CloseIcon />
            </button>
          </div>

          <div className="chat-messages flex-1 space-y-3 overflow-y-auto p-4">
            {messages.length === 0 && (
              <div className="chat-empty text-center text-slate-400">
                <p>Welcome. Ask me anything about your commute.</p>
              </div>
            )}

            {messages.map((msg, idx) => (
              <div key={idx}>
                {msg.type === 'user' && (
                  <div className="chat-message-row chat-message-row-user flex justify-end">
                    <div className="chat-message-bubble chat-message-bubble-user max-w-xs rounded-2xl rounded-tr-none bg-cyan-600 px-4 py-2 text-white">
                      {msg.text}
                    </div>
                    <span className="chat-avatar chat-avatar-user">
                      <UserIcon />
                    </span>
                  </div>
                )}

                {msg.type === 'bot' && (
                  <div className="chat-message-row chat-message-row-bot flex justify-start">
                    <span className="chat-avatar chat-avatar-bot">
                      <BotIcon />
                    </span>
                    <div className="chat-message-bubble chat-message-bubble-bot max-w-xs rounded-2xl rounded-tl-none bg-slate-800 px-4 py-2 text-slate-100">
                      {msg.text}
                    </div>
                  </div>
                )}

                {msg.type === 'suggestion' && (
                  <div className="chat-suggestion-block mt-3 space-y-2">
                    <p className="chat-suggestion-label inline-flex items-center gap-2 text-xs uppercase text-slate-400">
                      <LightbulbIcon />
                      Suggestions
                    </p>
                    {msg.suggestions.map((sug, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => {
                          setInput(sug);
                        }}
                        className="chat-suggestion-button w-full rounded-2xl border border-slate-700 bg-slate-800 px-3 py-2 text-left text-sm text-slate-200 transition hover:border-cyan-500 hover:bg-slate-700"
                      >
                        {sug}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {isLoading && (
              <div className="chat-message-row chat-message-row-bot flex justify-start">
                <span className="chat-avatar chat-avatar-bot">
                  <BotIcon />
                </span>
                <div className="chat-typing rounded-2xl rounded-tl-none bg-slate-800 px-4 py-2">
                  <div className="flex gap-1">
                    <div className="h-2 w-2 animate-bounce rounded-full bg-slate-400" style={{ animationDelay: '0ms' }} />
                    <div className="h-2 w-2 animate-bounce rounded-full bg-slate-400" style={{ animationDelay: '150ms' }} />
                    <div className="h-2 w-2 animate-bounce rounded-full bg-slate-400" style={{ animationDelay: '300ms' }} />
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {suggestions.length > 0 && messages.length === 1 && (
            <div className="chat-quick-suggestions border-t border-slate-700 px-4 py-3">
              <p className="chat-suggestion-label mb-2 text-xs uppercase text-slate-400">Quick suggestions</p>
              <div className="space-y-2">
                {suggestions.slice(0, 2).map((sug, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => {
                      setInput(sug);
                    }}
                    className="chat-suggestion-button block w-full rounded-2xl bg-slate-800 px-3 py-2 text-left text-sm text-slate-200 transition hover:bg-slate-700"
                  >
                    {sug}
                  </button>
                ))}
              </div>
            </div>
          )}

          <form onSubmit={handleSendMessage} className="chat-form border-t border-slate-700 p-4">
            <div className="flex gap-2">
              <input
                type="text"
                value={input}
                onChange={e => setInput(e.target.value)}
                placeholder="Ask about your route..."
                className="chat-input min-w-0 flex-1 rounded-2xl border border-slate-700 bg-slate-950 px-4 py-2 text-sm text-slate-100 outline-none focus:border-cyan-500"
                disabled={isLoading}
              />
              <button
                type="submit"
                disabled={isLoading || !input.trim()}
                className="chat-send-button inline-flex items-center justify-center gap-2 rounded-2xl bg-cyan-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-cyan-500 disabled:opacity-50"
              >
                <SendIcon />
                Send
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}

export default ChatBox;
