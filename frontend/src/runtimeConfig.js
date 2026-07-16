export const getGoogleMapsApiKey = () => {
  const buildTimeKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY?.trim();
  const runtimeKey = window.__COMMUTEIQ_CONFIG__?.googleMapsApiKey?.trim();

  return buildTimeKey || runtimeKey || '';
};
