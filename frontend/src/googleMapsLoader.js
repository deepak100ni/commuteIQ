let googleMapsPromise = null;
let previousAuthFailure = null;

const MAPS_CONSTRUCTOR_WAIT_MS = 1800;
const MAPS_CONSTRUCTOR_POLL_MS = 60;

const waitForMapsFeature = async predicate => {
  const startedAt = Date.now();

  while (Date.now() - startedAt < MAPS_CONSTRUCTOR_WAIT_MS) {
    const maps = window.google?.maps;
    if (maps && predicate(maps)) return maps;
    await new Promise(resolve => setTimeout(resolve, MAPS_CONSTRUCTOR_POLL_MS));
  }

  return window.google?.maps || null;
};

export const loadGoogleMapsScript = apiKey => {
  const trimmedKey = apiKey?.trim();

  if (window.google?.maps) {
    return Promise.resolve(window.google.maps);
  }

  if (!trimmedKey || trimmedKey === 'YOUR_GOOGLE_MAPS_API_KEY') {
    return Promise.reject(new Error('Google Maps API key is required.'));
  }

  if (googleMapsPromise) {
    return googleMapsPromise;
  }

  googleMapsPromise = new Promise((resolve, reject) => {
    if (!previousAuthFailure) {
      previousAuthFailure = window.gm_authFailure;
    }

    window.gm_authFailure = () => {
      if (typeof previousAuthFailure === 'function') {
        previousAuthFailure();
      }
      reject(new Error('Google Maps rejected the API key. Check API key restrictions, allowed referrers, billing, and Maps JavaScript API access.'));
    };

    const existingScript = document.getElementById('google-maps-script');
    if (existingScript) {
      existingScript.addEventListener('load', () => {
        resolve(window.google.maps);
      }, { once: true });
      existingScript.addEventListener('error', () => {
        reject(new Error('Google Maps script failed to load. Check network access to maps.googleapis.com and API key restrictions.'));
      }, { once: true });
      return;
    }

    const script = document.createElement('script');
    const params = new URLSearchParams({
      key: trimmedKey,
      libraries: 'places,marker',
      loading: 'async',
      v: 'weekly'
    });

    script.id = 'google-maps-script';
    script.src = `https://maps.googleapis.com/maps/api/js?${params.toString()}`;
    script.async = true;
    script.defer = true;
    script.onload = () => {
      if (window.google?.maps) {
        resolve(window.google.maps);
        return;
      }
      reject(new Error('Google Maps loaded without the maps library.'));
    };
    script.onerror = () => {
      reject(new Error('Google Maps script failed to load. Check network access to maps.googleapis.com and API key restrictions.'));
    };
    document.head.appendChild(script);
  }).catch(error => {
    googleMapsPromise = null;
    throw error;
  });

  return googleMapsPromise;
};

export const loadGoogleMapsLibrary = async libraryName => {
  const maps = window.google?.maps;

  if (!maps) {
    throw new Error('Google Maps is not available on the page yet.');
  }

  if (typeof maps.importLibrary === 'function') {
    try {
      const library = await maps.importLibrary(libraryName);
      return library;
    } catch (error) {
      const fallbackMaps = window.google?.maps;
      if (libraryName === 'maps' && fallbackMaps?.Map) return fallbackMaps;
      if (libraryName === 'core' && (fallbackMaps?.LatLng || fallbackMaps?.LatLngBounds)) return fallbackMaps;
      throw error;
    }
  }

  if (libraryName === 'maps' && maps.Map) {
    return maps;
  }

  if (libraryName === 'maps') {
    const loadedMaps = await waitForMapsFeature(candidateMaps => typeof candidateMaps.Map === 'function');
    if (loadedMaps?.Map) {
      return loadedMaps;
    }
  }

  if (libraryName === 'core' && (maps.LatLng || maps.LatLngBounds)) {
    return maps;
  }

  if (libraryName === 'core') {
    const loadedMaps = await waitForMapsFeature(candidateMaps => candidateMaps.LatLng || candidateMaps.LatLngBounds);
    if (loadedMaps?.LatLng || loadedMaps?.LatLngBounds) {
      return loadedMaps;
    }
  }

  if (libraryName === 'places' && maps.places) {
    return maps.places;
  }

  if (libraryName === 'marker') {
    return maps.marker || {};
  }

  if (libraryName === 'maps') {
    throw new Error('Google Maps rendering is not available for this API key. Enable Maps JavaScript API, billing, and the current localhost/deployment referrer for this key.');
  }

  throw new Error(`Google Maps ${libraryName} library is not available. Enable the required Google API for this key.`);
};
