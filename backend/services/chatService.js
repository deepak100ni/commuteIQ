const path = require('path');
const dotenv = require('dotenv');

const loadBackendEnv = () => {
  const envFile = process.env.NODE_ENV === 'production' ? '.env.production' : '.env';
  dotenv.config({ path: path.join(__dirname, '..', envFile), quiet: true });
};

loadBackendEnv();

const parseTimeoutMs = value => {
  const timeoutMs = Number.parseInt(value, 10);
  return Number.isFinite(timeoutMs) && timeoutMs > 0 ? timeoutMs : 25000;
};

const LLM_CONFIG = {
  gatewayUrl: (process.env.LLM_GATEWAY_URL || '').replace(/\/+$/, ''),
  apiKey: process.env.LLM_API_KEY || '',
  model: process.env.LLM_MODEL || 'gpt-4.1',
  timeoutMs: parseTimeoutMs(process.env.LLM_TIMEOUT_MS)
};

const chatResponses = {
  route: {
    keywords: ['route', 'best', 'fastest', 'quickest', 'recommend'],
    answer: context => {
      if (!context.bestRoute) return 'I can help you find the best route. Please enter your origin and destination.';
      const weatherDelay = context.bestRoute.weatherImpactMinutes > 5
        ? ` Weather adds about ${context.bestRoute.weatherImpactMinutes} minutes to the journey.`
        : '';
      return `The best route for your commute is ${context.bestRoute.name}. It takes approximately ${context.bestRoute.etaMinutes} minutes and is currently ${context.bestRoute.congestionLevel.toLowerCase()} traffic.${weatherDelay}`;
    }
  },
  weather: {
    keywords: ['weather', 'rain', 'storm', 'cold', 'hot', 'condition', 'climate'],
    answer: context => {
      if (!context.weather) return 'No weather data available. Please search for a route first.';
      const weather = context.weather;
      return `Current weather: ${weather.condition}. Temperature: ${weather.temperature ?? 'unknown'} C. Precipitation: ${weather.precipitation ?? 0} mm. This weather will add approximately ${weather.delayImpactMinutes} minutes to your trip.`;
    }
  },
  time: {
    keywords: ['time', 'how long', 'duration', 'eta', 'arrival', 'depart'],
    answer: context => {
      if (!context.bestRoute) return 'I need route information to give you timing details. Please search for a route first.';
      return `Your estimated travel time on the ${context.bestRoute.name} is ${context.bestRoute.etaMinutes} minutes from your selected departure time.`;
    }
  },
  alternative: {
    keywords: ['alternative', 'other', 'different', 'change', 'switch'],
    answer: () => 'You have alternative routes available. Compare ETA, traffic risk, weather delay, and road work before choosing.'
  },
  traffic: {
    keywords: ['traffic', 'congestion', 'busy', 'jam', 'slow'],
    answer: context => {
      if (!context.bestRoute) return 'Traffic conditions vary by route. Please search for a route to see current predictions.';
      return `Current traffic status: ${context.bestRoute.congestionLevel.toLowerCase()}. Risk level: ${context.bestRoute.delayRisk}. ${context.bestRoute.congestionLevel === 'High' ? 'Consider leaving earlier or taking an alternative route.' : 'Traffic looks manageable for your journey.'}`;
    }
  },
  alert: {
    keywords: ['alert', 'warning', 'advice', 'tip', 'suggest'],
    answer: context => {
      if (!context.alerts || context.alerts.length === 0) return 'No specific alerts for your journey right now.';
      return `Here are my tips: ${context.alerts.slice(0, 2).join(' And ')}`;
    }
  }
};

const generateSuggestions = context => {
  const suggestions = [];

  if (context.bestRoute?.congestionLevel === 'High') {
    suggestions.push('What alternative routes are available?');
  }

  if (context.weather?.delayImpactMinutes > 10) {
    suggestions.push('How will the weather affect my commute?');
  }

  if (context.bestRoute) {
    suggestions.push(`Is ${context.bestRoute.etaMinutes} minutes typical for this route?`);
  }

  return suggestions.length > 0 ? suggestions : ['Tell me about my route', 'How is the weather?', 'What are your tips?'];
};

const toFiniteNumber = value => {
  const number = Number(value);
  return Number.isFinite(number) ? number : undefined;
};

const roundOne = value => {
  const number = toFiniteNumber(value);
  return number === undefined ? undefined : Number(number.toFixed(1));
};

const compactRoute = route => {
  if (!route) return null;

  return {
    name: route.name,
    type: route.type,
    etaMinutes: route.etaMinutes,
    distanceKm: roundOne(route.distanceKm),
    congestionLevel: route.congestionLevel,
    delayRisk: route.delayRisk,
    trafficDelayMinutes: route.trafficDelayMinutes,
    weatherCondition: route.weatherCondition,
    weatherImpactMinutes: route.weatherImpactMinutes,
    constructionDelayMinutes: route.constructionDelayMinutes,
    advice: route.advice,
    liveTraffic: route.liveTraffic
      ? {
          timeBand: route.liveTraffic.timeBand,
          demandLabel: route.liveTraffic.demandLabel,
          expectedDelayMinutes: route.liveTraffic.expectedDelayMinutes,
          model: route.liveTraffic.model
        }
      : undefined,
    incidents: Array.isArray(route.incidents)
      ? route.incidents.slice(0, 3).map(incident => ({
          type: incident.type,
          delayMinutes: incident.delayMinutes,
          message: incident.message
        }))
      : []
  };
};

const compactWeather = weather => {
  if (!weather) return null;

  return {
    condition: weather.condition,
    temperature: weather.temperature,
    precipitation: weather.precipitation,
    delayImpactMinutes: weather.delayImpactMinutes,
    time: weather.time
  };
};

const buildCommuteContext = context => ({
  origin: context.origin || null,
  destination: context.destination || null,
  departureTime: context.departureTime || null,
  bestRoute: compactRoute(context.bestRoute),
  recommendedRoutes: Array.isArray(context.recommendedRoutes)
    ? context.recommendedRoutes.slice(0, 4).map(compactRoute)
    : [],
  weather: compactWeather(context.weather),
  alerts: Array.isArray(context.alerts) ? context.alerts.slice(0, 5) : []
});

const normalizeHistory = history => {
  if (!Array.isArray(history)) return [];

  return history
    .filter(item => ['user', 'assistant'].includes(item?.role) && typeof item?.content === 'string' && item.content.trim())
    .slice(-8)
    .map(item => ({
      role: item.role,
      content: item.content.trim().slice(0, 800)
    }));
};

const buildLlmMessages = ({ message, context, history }) => [
  {
    role: 'system',
    content: [
      'You are CommuteIQ, a helpful smart commute assistant.',
      'Answer the user using the provided commute context when it is available.',
      'Be practical, concise, and specific about ETA, traffic, weather, alerts, and alternatives.',
      'If the context is missing something, say what is missing and ask for the needed route details.',
      'Do not invent live traffic, weather, incidents, or route names that are not in the context.',
      'Keep answers to 2-5 short sentences unless the user asks for more detail.'
    ].join(' ')
  },
  {
    role: 'user',
    content: `Current commute context:\n${JSON.stringify(buildCommuteContext(context), null, 2)}`
  },
  ...normalizeHistory(history),
  {
    role: 'user',
    content: message
  }
];

const extractLlmText = data => {
  const choice = data?.choices?.[0];
  const content = choice?.message?.content;

  if (typeof content === 'string') return content.trim();
  if (Array.isArray(content)) {
    return content
      .map(part => part?.text || part?.content || '')
      .join('')
      .trim();
  }
  if (typeof choice?.text === 'string') return choice.text.trim();
  if (typeof data?.output_text === 'string') return data.output_text.trim();

  return '';
};

const ensureLlmConfigured = () => {
  const missingKeys = [];

  if (!LLM_CONFIG.gatewayUrl) missingKeys.push('LLM_GATEWAY_URL');
  if (!LLM_CONFIG.apiKey) missingKeys.push('LLM_API_KEY');

  if (missingKeys.length > 0) {
    const error = new Error(`Missing LLM configuration: ${missingKeys.join(', ')}`);
    error.code = 'LLM_CONFIG_MISSING';
    throw error;
  }
};

const callLlm = async ({ message, context, history }) => {
  ensureLlmConfigured();

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), LLM_CONFIG.timeoutMs);

  try {
    const response = await fetch(`${LLM_CONFIG.gatewayUrl}/v1/chat/completions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${LLM_CONFIG.apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: LLM_CONFIG.model,
        messages: buildLlmMessages({ message, context, history }),
        temperature: 0.4,
        max_tokens: 450
      }),
      signal: controller.signal
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      const error = new Error(data?.error?.message || `LLM gateway responded with ${response.status}`);
      error.status = response.status;
      throw error;
    }

    const text = extractLlmText(data);
    if (!text) throw new Error('LLM gateway returned an empty response');

    return text;
  } finally {
    clearTimeout(timeout);
  }
};

const findBestResponse = (message, context) => {
  const lowerMessage = message.toLowerCase();

  for (const response of Object.values(chatResponses)) {
    if (response.keywords.some(keyword => lowerMessage.includes(keyword))) {
      return response.answer(context);
    }
  }

  return `I understand you are asking about your commute from ${context.origin || 'your origin'} to ${context.destination || 'your destination'}. You can ask me about the best route, weather conditions, traffic, timing, or travel advice.`;
};

const respondToChat = async ({ message, context = {}, history = [] }) => {
  if (!message || !message.trim()) {
    const error = new Error('Message is required');
    error.status = 400;
    throw error;
  }

  const cleanMessage = message.trim();

  try {
    return {
      response: await callLlm({ message: cleanMessage, context, history }),
      suggestions: generateSuggestions(context),
      source: 'llm',
      timestamp: new Date().toISOString()
    };
  } catch (error) {
    if (error.code !== 'LLM_CONFIG_MISSING') {
      console.error('LLM chat request failed:', error.message);
    }
  }

  return {
    response: findBestResponse(cleanMessage, context),
    suggestions: generateSuggestions(context),
    source: 'fallback',
    timestamp: new Date().toISOString()
  };
};

module.exports = {
  respondToChat
};
