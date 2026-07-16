export const registerServiceWorker = () => {
  const isLocalhost = ['localhost', '127.0.0.1'].includes(window.location.hostname);
  if (!('serviceWorker' in navigator) || (!import.meta.env.PROD && !isLocalhost)) return;

  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/service-worker.js', { scope: '/' })
      .catch(() => {});
  });
};
