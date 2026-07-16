import { useEffect, useRef, useState } from 'react';
import { loadGoogleMapsLibrary, loadGoogleMapsScript } from './googleMapsLoader';
import { getGoogleMapsApiKey } from './runtimeConfig';

const getRouteColor = congestionLevel => {
  if (congestionLevel === 'High') return '#fb7185';
  if (congestionLevel === 'Medium') return '#facc15';
  return '#047857';
};

const getMapRouteColor = (route, isSelected) => {
  if (isSelected) return '#1a73e8';
  if (route.congestionLevel === 'High') return '#d93025';
  if (route.congestionLevel === 'Medium') return '#fbbc04';
  return '#5f6368';
};

const WORLD_CENTER = { lat: 20, lng: 0 };

const darkMapStyle = [
  { elementType: 'geometry', stylers: [{ color: '#0f172a' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#94a3b8' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#0f172a' }] },
  {
    featureType: 'poi',
    elementType: 'labels.text.fill',
    stylers: [{ color: '#64748b' }]
  },
  {
    featureType: 'road',
    elementType: 'geometry',
    stylers: [{ color: '#1e293b' }]
  },
  {
    featureType: 'road.highway',
    elementType: 'geometry',
    stylers: [{ color: '#0f172a' }]
  },
  {
    featureType: 'transit',
    elementType: 'geometry',
    stylers: [{ color: '#0f172a' }]
  },
  {
    featureType: 'water',
    elementType: 'geometry',
    stylers: [{ color: '#0f172a' }]
  }
];

const lightMapStyle = [
  {
    featureType: 'poi',
    elementType: 'labels.text.fill',
    stylers: [{ color: '#64748b' }]
  },
  {
    featureType: 'road',
    elementType: 'geometry',
    stylers: [{ color: '#e2e8f0' }]
  },
  {
    featureType: 'water',
    elementType: 'geometry',
    stylers: [{ color: '#bae6fd' }]
  }
];

const createRouteMarkerContent = (route, isSelected, variant) => {
  const marker = document.createElement('button');
  marker.type = 'button';
  marker.textContent = variant === 'start' ? 'A' : 'B';
  marker.title = `${route.name} ${variant}`;
  marker.style.width = isSelected ? '30px' : '24px';
  marker.style.height = isSelected ? '30px' : '24px';
  marker.style.borderRadius = '9999px';
  marker.style.border = '2px solid #ffffff';
  marker.style.background = variant === 'start' ? '#1a73e8' : getRouteColor(route.congestionLevel);
  marker.style.color = '#ffffff';
  marker.style.fontSize = '11px';
  marker.style.fontWeight = '800';
  marker.style.cursor = 'pointer';
  marker.style.opacity = isSelected ? '1' : '0.7';
  marker.style.boxShadow = isSelected ? '0 8px 18px rgba(26, 115, 232, 0.35)' : '0 4px 10px rgba(15, 23, 42, 0.18)';
  return marker;
};

const addAdvancedMarkerClick = (marker, handler) => {
  if (typeof marker.addEventListener === 'function') {
    marker.addEventListener('gmp-click', handler);
    return;
  }
  marker.addListener?.('click', handler);
};

const escapeHtml = value => String(value ?? '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#039;');

const formatTemperature = value => (value === null || value === undefined ? 'Temp unavailable' : `${Math.round(value)} C`);
const formatDistance = value => (Number.isFinite(value) ? `${value.toFixed(1)} km` : 'N/A');

const formatDepartureTime = value => {
  if (!value) return 'Selected departure';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

const getWeatherSummary = weatherForecast => {
  const origin = weatherForecast?.origin || weatherForecast?.locations?.find(location => location.role === 'origin') || weatherForecast?.locations?.[0];
  const destination = weatherForecast?.destination || weatherForecast?.locations?.find(location => location.role === 'destination') || origin;

  return {
    origin: origin?.current || null,
    originLabel: origin?.label || 'Origin',
    destination: destination?.current || null,
    destinationLabel: destination?.label || 'Destination'
  };
};

const getTrafficTone = congestionLevel => {
  if (congestionLevel === 'High') return 'high';
  if (congestionLevel === 'Medium') return 'medium';
  return 'low';
};

const getTrafficStrength = route => {
  const byDelay = Number(route?.trafficDelayMinutes || 0) * 4;
  const byRisk = route?.congestionLevel === 'High' ? 88 : route?.congestionLevel === 'Medium' ? 58 : 28;
  return Math.max(18, Math.min(96, Math.round(Math.max(byDelay, byRisk))));
};

const buildRouteInfoContent = ({ route, commuteData, originLabel, destinationLabel }) => {
  const weather = getWeatherSummary(commuteData?.weatherForecast);
  const originWeather = weather.origin;
  const destinationWeather = weather.destination;
  const trafficTone = getTrafficTone(route.congestionLevel);
  const trafficStrength = getTrafficStrength(route);
  const departureLabel = formatDepartureTime(commuteData?.departureTime || route.liveTraffic?.departureTime);

  return `
    <div class="map-route-info map-route-info-${trafficTone}">
      <div class="map-route-info-header">
        <div>
          <span class="map-route-info-kicker">${escapeHtml(route.choiceLabel || 'Selected route')}</span>
          <strong class="map-route-info-title">${escapeHtml(route.name)}</strong>
        </div>
        <span class="map-route-info-status">${escapeHtml(route.congestionLevel || 'Live')} traffic</span>
      </div>

      <div class="map-route-info-path">
        <div class="map-route-info-stop">
          <i>A</i>
          <div>
            <span>Origin</span>
            <strong>${escapeHtml(originLabel || commuteData?.origin || 'Origin')}</strong>
          </div>
        </div>
        <div class="map-route-info-line"></div>
        <div class="map-route-info-stop">
          <i>B</i>
          <div>
            <span>Destination</span>
            <strong>${escapeHtml(destinationLabel || commuteData?.destination || 'Destination')}</strong>
          </div>
        </div>
      </div>

      <div class="map-route-info-grid">
        <div>
          <span>ETA</span>
          <strong>${route.etaMinutes || 'N/A'} min</strong>
        </div>
        <div>
          <span>Delay</span>
          <strong>+${route.trafficDelayMinutes || 0} min</strong>
        </div>
        <div>
          <span>Distance</span>
          <strong>${escapeHtml(formatDistance(route.distanceKm))}</strong>
        </div>
        <div>
          <span>Departure</span>
          <strong>${escapeHtml(departureLabel)}</strong>
        </div>
      </div>

      <div class="map-route-info-traffic">
        <div class="map-route-info-traffic-copy">
          <span>Traffic forecast</span>
          <strong>${escapeHtml(route.liveTraffic?.timeBand || 'Selected time')}</strong>
        </div>
        <div class="map-route-info-meter" aria-hidden="true">
          <span style="width:${trafficStrength}%"></span>
        </div>
      </div>

      <div class="map-route-info-weather">
        <div>
          <span>${escapeHtml(weather.originLabel)} current weather</span>
          <strong>${escapeHtml(originWeather?.condition || 'N/A')}</strong>
          <em>${formatTemperature(originWeather?.temperature)}</em>
        </div>
        <div>
          <span>${escapeHtml(weather.destinationLabel)} current weather</span>
          <strong>${escapeHtml(destinationWeather?.condition || 'N/A')}</strong>
          <em>${formatTemperature(destinationWeather?.temperature)}</em>
        </div>
      </div>
    </div>
  `;
};

function MapView({ routes = [], selectedRouteId, onRouteSelect, theme = 'dark', commuteData = null, originLabel = '', destinationLabel = '', showUserLocation = false }) {
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const infoWindowRef = useRef(null);
  const mapsLibraryRef = useRef(null);
  const coreLibraryRef = useRef(null);
  const markerLibraryRef = useRef(null);
  const overlaysRef = useRef([]);
  const userLocationMarkerRef = useRef(null);
  const userLocationCircleRef = useRef(null);
  const locationWatchIdRef = useRef(null);
  const locationRequestStartedRef = useRef(false);
  const [googleReady, setGoogleReady] = useState(false);
  const [mapError, setMapError] = useState(null);
  const selectedRoute = routes.find(route => route.id === selectedRouteId) || routes[0];
  const [userLocation, setUserLocation] = useState(null);
  const [locationAccuracy, setLocationAccuracy] = useState(null);
  const [locationStatus, setLocationStatus] = useState('idle');
  const hasRoutePaths = routes.some(route => route?.path?.length);
  const getMapsConstructor = constructorName =>
    mapsLibraryRef.current?.[constructorName]
    || coreLibraryRef.current?.[constructorName]
    || markerLibraryRef.current?.[constructorName]
    || window.google?.maps?.[constructorName];

  useEffect(() => {
    const apiKey = getGoogleMapsApiKey();
    loadGoogleMapsScript(apiKey)
      .then(async () => {
        const mapsLibrary = await loadGoogleMapsLibrary('maps');
        let coreLibrary = window.google?.maps || null;
        try {
          coreLibrary = await loadGoogleMapsLibrary('core');
        } catch {
          // Fall back to constructors already available on window.google.maps.
        }
        mapsLibraryRef.current = mapsLibrary || window.google?.maps || null;
        coreLibraryRef.current = coreLibrary || window.google?.maps || null;
        try {
          markerLibraryRef.current = await loadGoogleMapsLibrary('marker');
        } catch {
          markerLibraryRef.current = window.google?.maps?.marker || null;
        }
        setMapError(null);
        setGoogleReady(true);
      })
      .catch(error => {
        setMapError(error.message || 'Map could not load. Set VITE_GOOGLE_MAPS_API_KEY and make sure Maps JavaScript API is enabled for the key.');
      });
  }, []);

  useEffect(() => {
    if (!googleReady || !mapContainerRef.current) return;
    const MapConstructor = getMapsConstructor('Map');
    const InfoWindowConstructor = getMapsConstructor('InfoWindow');

    try {
      if (typeof MapConstructor !== 'function') {
        throw new Error('Google Maps rendering library is not available yet.');
      }

      if (!mapRef.current) {
        const initialCenter = routes[0]?.path?.[0] || userLocation || WORLD_CENTER;
        mapRef.current = new MapConstructor(mapContainerRef.current, {
          center: initialCenter,
          zoom: routes[0]?.path?.[0] ? 13 : userLocation ? 14 : 2,
          mapId: import.meta.env.VITE_GOOGLE_MAP_ID || 'DEMO_MAP_ID',
          disableDefaultUI: true,
          zoomControl: true,
          streetViewControl: false
        });
      }

      mapRef.current.setOptions({
        styles: theme === 'light' ? lightMapStyle : darkMapStyle
      });

      if (!infoWindowRef.current) {
        if (typeof InfoWindowConstructor === 'function') {
          infoWindowRef.current = new InfoWindowConstructor({
            ariaLabel: 'Selected route details',
            maxWidth: 342
          });
        }
      }
    } catch (error) {
      setMapError(error.message || 'Map could not render.');
    }
  }, [googleReady, routes, theme, userLocation]);

  useEffect(() => {
    if (!googleReady || !showUserLocation || hasRoutePaths || locationRequestStartedRef.current) return undefined;
    if (!navigator.geolocation) {
      setLocationStatus('unavailable');
      return undefined;
    }

    let isMounted = true;
    let hasReceivedPosition = false;
    locationRequestStartedRef.current = true;
    setLocationStatus('locating');

    const handlePosition = position => {
      if (!isMounted) return;

      hasReceivedPosition = true;
      setUserLocation({
        lat: position.coords.latitude,
        lng: position.coords.longitude
      });
      setLocationAccuracy(Number.isFinite(position.coords.accuracy) ? Math.round(position.coords.accuracy) : null);
      setLocationStatus('ready');
    };

    const handleLocationError = error => {
      if (!isMounted || hasReceivedPosition) return;
      setLocationStatus(error.code === error.PERMISSION_DENIED ? 'denied' : 'error');
    };

    navigator.geolocation.getCurrentPosition(handlePosition, handleLocationError, {
      enableHighAccuracy: false,
      maximumAge: 300000,
      timeout: 15000
    });

    locationWatchIdRef.current = navigator.geolocation.watchPosition(handlePosition, handleLocationError, {
      enableHighAccuracy: true,
      maximumAge: 30000,
      timeout: 20000
    });

    return () => {
      isMounted = false;
      if (locationWatchIdRef.current !== null) {
        navigator.geolocation.clearWatch(locationWatchIdRef.current);
        locationWatchIdRef.current = null;
      }
      locationRequestStartedRef.current = false;
    };
  }, [googleReady, showUserLocation, hasRoutePaths]);

  useEffect(() => {
    if (!googleReady || !mapRef.current || !showUserLocation || hasRoutePaths || !userLocation) return undefined;
    const map = mapRef.current;
    const position = { lat: userLocation.lat, lng: userLocation.lng };
    const CircleConstructor = getMapsConstructor('Circle');
    const AdvancedMarkerElement = markerLibraryRef.current?.AdvancedMarkerElement || window.google?.maps?.marker?.AdvancedMarkerElement;
    const LegacyMarker = getMapsConstructor('Marker');
    const SymbolPath = window.google?.maps?.SymbolPath;

    if (userLocationMarkerRef.current) {
      if (typeof userLocationMarkerRef.current.setMap === 'function') {
        userLocationMarkerRef.current.setMap(null);
      } else {
        userLocationMarkerRef.current.map = null;
      }
      userLocationMarkerRef.current = null;
    }
    if (userLocationCircleRef.current) {
      userLocationCircleRef.current.setMap(null);
      userLocationCircleRef.current = null;
    }

    try {
      if (typeof CircleConstructor === 'function') {
        userLocationCircleRef.current = new CircleConstructor({
          map,
          center: position,
          radius: Math.max(45, Math.min(locationAccuracy || 85, 220)),
          strokeColor: '#ffffff',
          strokeOpacity: 0.95,
          strokeWeight: 2,
          fillColor: '#22d3ee',
          fillOpacity: 0.72,
          zIndex: 1000
        });
      }

      if (LegacyMarker) {
        userLocationMarkerRef.current = new LegacyMarker({
          map,
          position,
          title: 'Your current location',
          icon: SymbolPath?.CIRCLE
            ? {
                path: SymbolPath.CIRCLE,
                scale: 8,
                fillColor: '#22d3ee',
                fillOpacity: 1,
                strokeColor: '#ffffff',
                strokeWeight: 3
              }
            : undefined
        });
      } else if (AdvancedMarkerElement) {
        const markerContent = document.createElement('span');
        markerContent.className = 'current-location-marker';
        markerContent.setAttribute('aria-hidden', 'true');
        userLocationMarkerRef.current = new AdvancedMarkerElement({
          map,
          position,
          title: 'Your current location',
          content: markerContent
        });
      }
    } catch {
      // Keep the base map usable even when the optional location marker fails.
    }

    map.setCenter(position);
    map.panTo(position);
    map.setZoom(15);

    return () => {
      if (userLocationMarkerRef.current) {
        if (typeof userLocationMarkerRef.current.setMap === 'function') {
          userLocationMarkerRef.current.setMap(null);
        } else {
          userLocationMarkerRef.current.map = null;
        }
        userLocationMarkerRef.current = null;
      }
      if (userLocationCircleRef.current) {
        userLocationCircleRef.current.setMap(null);
        userLocationCircleRef.current = null;
      }
    };
  }, [googleReady, showUserLocation, hasRoutePaths, userLocation, locationAccuracy]);

  useEffect(() => {
    if (!googleReady || !mapRef.current) return;
    const LatLngBoundsConstructor = getMapsConstructor('LatLngBounds');
    const PolylineConstructor = getMapsConstructor('Polyline');
    if (
      typeof LatLngBoundsConstructor !== 'function'
      || typeof PolylineConstructor !== 'function'
    ) {
      return;
    }

    const map = mapRef.current;

    overlaysRef.current.forEach(overlay => {
      if (typeof overlay.setMap === 'function') {
        overlay.setMap(null);
        return;
      }
      overlay.map = null;
    });
    overlaysRef.current = [];
    infoWindowRef.current?.close();

    const AdvancedMarkerElement = window.google?.maps?.marker?.AdvancedMarkerElement;
    const LegacyMarker = getMapsConstructor('Marker');
    const bounds = new LatLngBoundsConstructor();

    const openRouteInfoWindow = (route, path) => {
      if (!infoWindowRef.current || !path.length) return;
      const midpoint = path[Math.floor(path.length / 2)];
      infoWindowRef.current.setContent(buildRouteInfoContent({
        route,
        commuteData,
        originLabel,
        destinationLabel
      }));
      infoWindowRef.current.setPosition(midpoint);
      infoWindowRef.current.open({
        map,
        shouldFocus: false
      });
    };

    const sortedRoutes = [...routes].sort((a, b) => {
      if (a.id === selectedRouteId) return 1;
      if (b.id === selectedRouteId) return -1;
      return 0;
    });

    sortedRoutes.forEach(route => {
      if (!route.path?.length) return;
      const isSelected = !selectedRouteId || route.id === selectedRouteId;
      const path = route.path.map(point => ({ lat: point.lat, lng: point.lng }));
      const routeColor = getMapRouteColor(route, isSelected);
      const routeCasing = new PolylineConstructor({
        path,
        geodesic: true,
        strokeColor: '#ffffff',
        strokeOpacity: isSelected ? 0.9 : 0.58,
        strokeWeight: isSelected ? 11 : 7,
        zIndex: isSelected ? 30 : 8
      });
      routeCasing.addListener('click', () => {
        onRouteSelect?.(route.id);
        openRouteInfoWindow(route, path);
      });
      routeCasing.setMap(map);
      overlaysRef.current.push(routeCasing);

      const line = new PolylineConstructor({
        path,
        geodesic: true,
        strokeColor: routeColor,
        strokeOpacity: isSelected ? 1 : 0.76,
        strokeWeight: isSelected ? 7 : 4,
        zIndex: isSelected ? 35 : 10
      });
      line.addListener('click', () => {
        onRouteSelect?.(route.id);
        openRouteInfoWindow(route, path);
      });
      line.setMap(map);
      overlaysRef.current.push(line);

      path.forEach(latlng => bounds.extend(latlng));

      if (!AdvancedMarkerElement) {
        if (LegacyMarker) {
          const startMarker = new LegacyMarker({
            position: path[0],
            map,
            title: `${route.name} start`,
            label: {
              text: 'A',
              color: '#ffffff',
              fontWeight: '800'
            },
            opacity: isSelected ? 1 : 0.7
          });
          startMarker.addListener('click', () => {
            onRouteSelect?.(route.id);
            openRouteInfoWindow(route, path);
          });

          const endMarker = new LegacyMarker({
            position: path[path.length - 1],
            map,
            title: `${route.name} finish`,
            label: {
              text: 'B',
              color: '#ffffff',
              fontWeight: '800'
            },
            opacity: isSelected ? 1 : 0.7
          });
          endMarker.addListener('click', () => {
            onRouteSelect?.(route.id);
            openRouteInfoWindow(route, path);
          });
          overlaysRef.current.push(startMarker, endMarker);
        }
        return;
      }

      const startMarker = new AdvancedMarkerElement({
        position: path[0],
        map,
        title: `${route.name} start`,
        content: createRouteMarkerContent(route, isSelected, 'start')
      });
      addAdvancedMarkerClick(startMarker, () => {
        onRouteSelect?.(route.id);
        openRouteInfoWindow(route, path);
      });

      const endMarker = new AdvancedMarkerElement({
        position: path[path.length - 1],
        map,
        title: `${route.name} finish`,
        content: createRouteMarkerContent(route, isSelected, 'finish')
      });
      addAdvancedMarkerClick(endMarker, () => {
        onRouteSelect?.(route.id);
        openRouteInfoWindow(route, path);
      });
      overlaysRef.current.push(startMarker, endMarker);

      if (isSelected) {
        openRouteInfoWindow(route, path);
      }
    });

    if (!bounds.isEmpty()) {
      map.fitBounds(bounds, 80);
    }
  }, [googleReady, routes, selectedRouteId, onRouteSelect, commuteData, originLabel, destinationLabel]);

  const mapTitle = hasRoutePaths ? selectedRoute?.name || 'Route options' : showUserLocation ? 'Current location' : 'Route options';
  const mapDescription = (() => {
    if (hasRoutePaths) return 'Selected route uses a Google-style blue line; alternates keep risk color cues.';
    if (!showUserLocation) return 'Selected route uses a Google-style blue line; alternates keep risk color cues.';
    if (locationStatus === 'denied') return 'Allow location access in your browser to center the map on your position.';
    if (locationStatus === 'unavailable') return 'Location is unavailable in this browser. The map starts from a world view.';
    if (locationStatus === 'error') return 'Unable to read your location. The map starts from a world view.';
    if (locationStatus === 'locating') return 'Finding your current live location...';
    if (locationStatus === 'ready') return locationAccuracy ? `Showing your current live location, accurate to about ${locationAccuracy} m.` : 'Showing your current live location before route details load.';
    return 'Allow location access to show your current live location.';
  })();

  return (
    <div className="map-panel overflow-hidden rounded-3xl border border-slate-800 bg-slate-900/80 shadow-glow">
      <div className="map-panel-header flex items-start justify-between gap-4 px-5 py-4">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Live map</p>
          <h2 className="mt-1 text-xl font-semibold text-white">{mapTitle}</h2>
          <p className="mt-1 text-sm text-slate-400">{mapDescription}</p>
        </div>
        {hasRoutePaths && (
          <div className="map-route-legend" aria-label="Route legend">
            <span className="map-route-legend-item map-route-legend-selected">
              <i />
              Selected
            </span>
            <span className="map-route-legend-item map-route-legend-low">
              <i />
              Low
            </span>
            <span className="map-route-legend-item map-route-legend-medium">
              <i />
              Medium
            </span>
            <span className="map-route-legend-item map-route-legend-high">
              <i />
              High
            </span>
          </div>
        )}
      </div>
      <div ref={mapContainerRef} className="map-panel-canvas flex h-[460px] items-center justify-center border-t border-slate-800 bg-slate-950 text-center text-sm text-slate-400">
        {mapError}
      </div>
    </div>
  );
}

export default MapView;
