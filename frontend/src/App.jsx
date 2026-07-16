import { forwardRef, useEffect, useRef, useState } from 'react';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import MapView from './MapView';
import ChatBox from './ChatBox';
import { loadGoogleMapsLibrary, loadGoogleMapsScript } from './googleMapsLoader';
import { syncPortalAppParam, withPortalAppParam } from './portalRouting';
import { getGoogleMapsApiKey } from './runtimeConfig';

const ThemeToggleIcon = ({ isLightTheme }) => {
  if (isLightTheme) {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 12.8A8.5 8.5 0 1 1 11.2 3a6.6 6.6 0 0 0 9.8 9.8Z" />
      </svg>
    );
  }

  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2" />
      <path d="M12 20v2" />
      <path d="m4.93 4.93 1.41 1.41" />
      <path d="m17.66 17.66 1.41 1.41" />
      <path d="M2 12h2" />
      <path d="M20 12h2" />
      <path d="m6.34 17.66-1.41 1.41" />
      <path d="m19.07 4.93-1.41 1.41" />
    </svg>
  );
};

const SwapLocationsIcon = ({ className = 'h-5 w-5' }) => (
  <svg aria-hidden="true" viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="m16 3 4 4-4 4" />
    <path d="M4 7h16" />
    <path d="m8 21-4-4 4-4" />
    <path d="M20 17H4" />
  </svg>
);

const ToArrowIcon = ({ className = 'h-5 w-5' }) => (
  <svg aria-hidden="true" viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M5 12h14" />
    <path d="m13 6 6 6-6 6" />
  </svg>
);

const WeatherMiniIcon = ({ type, className = 'h-7 w-7' }) => {
  const key = String(type || '').toLowerCase();
  const iconClass = className;

  if (key.includes('moon') && !key.includes('cloud')) {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24" className={iconClass} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 12.8A8.5 8.5 0 1 1 11.2 3a6.6 6.6 0 0 0 9.8 9.8Z" />
      </svg>
    );
  }

  if (key.includes('rain') || key.includes('storm') || key.includes('sleet') || key.includes('hail')) {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24" className={iconClass} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M17.5 18a4.5 4.5 0 0 0 .4-9 6 6 0 0 0-11.3-1.7A4.8 4.8 0 0 0 7 18h10.5Z" />
        <path d="M8 21v-1" />
        <path d="M12 21v-1" />
        <path d="M16 21v-1" />
      </svg>
    );
  }

  if (key.includes('cloud') || key.includes('fog') || key.includes('overcast')) {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24" className={iconClass} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M17.5 18a4.5 4.5 0 0 0 .4-9 6 6 0 0 0-11.3-1.7A4.8 4.8 0 0 0 7 18h10.5Z" />
        <path d="M4 21h16" />
      </svg>
    );
  }

  if (key.includes('snow')) {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24" className={iconClass} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 3v18" />
        <path d="m5 7 14 10" />
        <path d="m19 7-14 10" />
      </svg>
    );
  }

  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className={iconClass} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2" />
      <path d="M12 20v2" />
      <path d="M4.93 4.93 6.34 6.34" />
      <path d="m17.66 17.66 1.41 1.41" />
      <path d="M2 12h2" />
      <path d="M20 12h2" />
      <path d="m6.34 17.66-1.41 1.41" />
      <path d="m19.07 4.93-1.41 1.41" />
    </svg>
  );
};

const AlertTriangleIcon = ({ className = 'h-5 w-5' }) => (
  <svg aria-hidden="true" viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M10.3 4.2 2.5 17.5A2 2 0 0 0 4.2 20h15.6a2 2 0 0 0 1.7-2.5L13.7 4.2a2 2 0 0 0-3.4 0Z" />
    <path d="M12 9v4" />
    <path d="M12 17h.01" />
  </svg>
);

const InfoCircleIcon = ({ className = 'h-5 w-5' }) => (
  <svg aria-hidden="true" viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="9" />
    <path d="M12 11v5" />
    <path d="M12 8h.01" />
  </svg>
);

const ClockIcon = ({ className = 'h-5 w-5' }) => (
  <svg aria-hidden="true" viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </svg>
);

const CalendarIcon = ({ className = 'h-5 w-5' }) => (
  <svg aria-hidden="true" viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M8 2v4" />
    <path d="M16 2v4" />
    <rect x="3" y="4" width="18" height="18" rx="2" />
    <path d="M3 10h18" />
    <path d="M8 14h.01" />
    <path d="M12 14h.01" />
    <path d="M16 14h.01" />
    <path d="M8 18h.01" />
    <path d="M12 18h.01" />
  </svg>
);

const BookmarkIcon = ({ className = 'h-5 w-5' }) => (
  <svg aria-hidden="true" viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M19 21 12 17 5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2Z" />
  </svg>
);

const XIcon = ({ className = 'h-4 w-4' }) => (
  <svg aria-hidden="true" viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round">
    <path d="M18 6 6 18" />
    <path d="m6 6 12 12" />
  </svg>
);

const ResetDataIcon = ({ className = 'h-4 w-4' }) => (
  <svg aria-hidden="true" viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 12a9 9 0 0 1 15.2-6.5" />
    <path d="M18 3v4h-4" />
    <path d="M21 12a9 9 0 0 1-15.2 6.5" />
    <path d="M6 21v-4h4" />
  </svg>
);

const ShieldCheckIcon = ({ className = 'h-5 w-5' }) => (
  <svg aria-hidden="true" viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20 13c0 5-3.5 7.5-7.3 8.8a2 2 0 0 1-1.4 0C7.5 20.5 4 18 4 13V5.8a2 2 0 0 1 1.1-1.8l6-2.7a2 2 0 0 1 1.8 0l6 2.7A2 2 0 0 1 20 5.8Z" />
    <path d="m9 12 2 2 4-4" />
  </svg>
);

const RouteNodeIcon = ({ className = 'h-5 w-5' }) => (
  <svg aria-hidden="true" viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="6" cy="19" r="3" />
    <circle cx="18" cy="5" r="3" />
    <path d="M9 19h1.5A5.5 5.5 0 0 0 16 13.5v-5" />
  </svg>
);

const OfficeTravelIcon = ({ className = 'h-5 w-5' }) => (
  <svg aria-hidden="true" viewBox="0 0 28 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4.2 20V8.5a2.2 2.2 0 0 1 2.2-2.2h7.1a2.2 2.2 0 0 1 2.2 2.2V20" />
    <path d="M2.8 20h14.4" />
    <path d="M7.4 10h1.7M11 10h1.7M7.4 13h1.7M11 13h1.7M7.4 16h5.3" />
    <path d="M17.4 18.2c3.8-.8 5.2-2.8 5.2-5.7" />
    <path d="M26.2 7.4c0 3.1-3.7 6.3-3.7 6.3s-3.7-3.2-3.7-6.3a3.7 3.7 0 0 1 7.4 0Z" />
    <circle cx="22.5" cy="7.4" r="1" />
  </svg>
);

const SparklesIcon = ({ className = 'h-5 w-5' }) => (
  <svg aria-hidden="true" viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9.9 4.2 11 7.3a2 2 0 0 0 1.2 1.2l3.1 1.1-3.1 1.1a2 2 0 0 0-1.2 1.2L9.9 15l-1.1-3.1a2 2 0 0 0-1.2-1.2L4.5 9.6l3.1-1.1a2 2 0 0 0 1.2-1.2Z" />
    <path d="M18 13v2" />
    <path d="M18 19v2" />
    <path d="M16 17h-2" />
    <path d="M22 17h-2" />
  </svg>
);

const formatTemperature = value => (value === null || value === undefined ? 'Temp unavailable' : `${Math.round(value)} C`);
const formatPrecipitation = value => `${value ?? 0} mm`;
const formatTrafficWindow = route => route?.liveTraffic?.timeBand || 'Selected time';
const formatSuggestionTime = date => date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
const MAX_DEPARTURE_DAYS = 7;
const MAX_DEPARTURE_OFFSET_MS = MAX_DEPARTURE_DAYS * 24 * 60 * 60 * 1000;

const getDepartureTimeError = (value, referenceDate = new Date()) => {
  const selectedDate = new Date(value);
  if (Number.isNaN(selectedDate.getTime())) return 'Please choose a valid departure time.';
  if (selectedDate < referenceDate) return 'Departure time has passed. Update it before refreshing the forecast.';
  if (selectedDate > new Date(referenceDate.getTime() + MAX_DEPARTURE_OFFSET_MS)) return `Departure time must be within the next ${MAX_DEPARTURE_DAYS} days.`;
  return '';
};

const getRiskTone = value => {
  const normalized = normalizeInsightText(value);
  if (normalized.includes('high')) return 'high';
  if (normalized.includes('moderate') || normalized.includes('medium')) return 'medium';
  if (normalized.includes('low')) return 'low';
  return 'neutral';
};

const getDelayTone = value => {
  const delay = Number(value || 0);
  if (delay >= 10) return 'high';
  if (delay > 0) return 'medium';
  return 'low';
};

const RiskLevelIcon = ({ tone, className = 'h-3.5 w-3.5' }) => {
  if (tone === 'low') return <ShieldCheckIcon className={className} />;
  return <AlertTriangleIcon className={className} />;
};

const getBadge = value => {
  const tone = getRiskTone(value);

  return (
    <span className={`risk-badge risk-badge-${tone} inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold`}>
      <RiskLevelIcon tone={tone} />
      {value}
    </span>
  );
};

const getLabeledRiskBadge = (label, value) => {
  const tone = getRiskTone(value);

  return (
    <span className={`risk-badge risk-badge-${tone} inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold`}>
      <RiskLevelIcon tone={tone} />
      <span className="opacity-80">{label}:</span>
      <span>{value}</span>
    </span>
  );
};

const DelayChip = ({ children, delayMinutes, tone }) => {
  const delayTone = tone || getDelayTone(delayMinutes);

  return (
    <div className={`delay-chip delay-chip-${delayTone} rounded-2xl bg-slate-950/70 p-3 text-sm text-slate-300`}>
      <ClockIcon className="h-4 w-4" />
      <span>{children}</span>
    </div>
  );
};

const getIncidentRiskLabel = (incident, route) => {
  const type = String(incident?.type || '').toLowerCase();
  const weatherCondition = String(route?.weatherCondition || '').toLowerCase();

  if (type.includes('traffic')) return 'Traffic risk';
  if (type.includes('construction')) return 'Roadwork risk';
  if (weatherCondition && type === weatherCondition) return 'Weather risk';
  if (route?.weatherImpactMinutes > 0) return 'Weather risk';
  return 'Route risk';
};

const RouteRiskReasonPill = ({ incident, route }) => (
  <span className={`route-risk-reason route-risk-reason-${getDelayTone(incident.delayMinutes)} rounded-full px-3 py-1 text-xs font-semibold`}>
    <AlertTriangleIcon className="h-3.5 w-3.5" />
    <span>{getIncidentRiskLabel(incident, route)}: {incident.type}</span>
    <span>+{incident.delayMinutes} min</span>
  </span>
);

const RouteEtaPill = ({ minutes }) => (
  <span className="route-signal-pill route-signal-eta rounded-2xl px-3 py-2 text-sm">
    <ClockIcon className="h-3.5 w-3.5" />
    <span className="route-signal-copy">
      <span className="route-signal-label">ETA</span>
      <strong>{minutes} min</strong>
    </span>
  </span>
);

const RouteDelayRiskPill = ({ risk }) => {
  const tone = getRiskTone(risk);

  return (
    <span className={`route-signal-pill route-signal-risk route-signal-${tone} rounded-2xl px-3 py-2 text-sm`}>
      <RiskLevelIcon tone={tone} className="h-3.5 w-3.5" />
      <span className="route-signal-copy">
        <span className="route-signal-label">Delay risk</span>
        <strong>{risk}</strong>
      </span>
    </span>
  );
};

const getLeaveTimeOffsets = route => {
  const tone = getRiskTone(route?.delayRisk || route?.congestionLevel);
  if (tone === 'high') return [-20, -10, 0];
  if (tone === 'medium') return [-10, 0, 10];
  return [0, 10, 20];
};

const getPreferredLeaveOffset = route => {
  const tone = getRiskTone(route?.delayRisk || route?.congestionLevel);
  if (tone === 'high') return -20;
  if (tone === 'medium') return -10;
  return 0;
};

const estimateEtaForOffset = (route, offsetMinutes) => {
  const routePressure = Number(route?.trafficDelayMinutes || 0) + Number(route?.weatherImpactMinutes || 0) + Number(route?.constructionDelayMinutes || 0);
  const offsetPressure = Math.round(Math.abs(offsetMinutes) / 10 + routePressure / 10);
  const adjustment = offsetMinutes < 0
    ? -Math.min(8, offsetPressure)
    : offsetMinutes > 0
      ? Math.min(8, offsetPressure)
      : 0;

  return Math.max(3, Number(route?.etaMinutes || 0) + adjustment);
};

const buildLeaveTimeSuggestions = (route, commuteData) => {
  const departureSource = commuteData?.departureTime || route?.liveTraffic?.departureTime;
  const baseDeparture = new Date(departureSource);
  if (!route || Number.isNaN(baseDeparture.getTime())) return [];

  const preferredOffset = getPreferredLeaveOffset(route);

  return getLeaveTimeOffsets(route).map(offsetMinutes => {
    const leaveAt = new Date(baseDeparture.getTime() + offsetMinutes * 60000);
    const etaMinutes = estimateEtaForOffset(route, offsetMinutes);
    const arriveAt = new Date(leaveAt.getTime() + etaMinutes * 60000);
    const tone = offsetMinutes < 0 ? 'low' : offsetMinutes > 0 ? getRiskTone(route.delayRisk) : getRiskTone(route.congestionLevel);

    return {
      offsetMinutes,
      leaveAt,
      arriveAt,
      etaMinutes,
      tone,
      isRecommended: offsetMinutes === preferredOffset
    };
  });
};

const describeWeatherImpact = weather => {
  if (!weather) return 'Weather impact will appear after route analysis.';

  const condition = weather.condition || 'Current weather';
  const delay = weather.delayImpactMinutes ?? 0;
  const conditionText = condition.toLowerCase();

  if (delay <= 0) {
    if (conditionText.includes('clear')) {
      return 'Weather is clear, so no weather-related delay is expected.';
    }
    return `${condition} conditions are not expected to slow this commute.`;
  }

  return `${condition} may add about ${delay} min to travel time, so the ETA includes a weather buffer.`;
};

const normalizeInsightText = value => String(value || '').trim().toLowerCase();

const getPrimaryAlert = commuteData => {
  const alerts = commuteData?.alerts || [];
  if (!alerts.length) return 'Alerts update automatically after your first forecast.';

  const liveHeadline = normalizeInsightText(commuteData?.live?.headline);
  return alerts.find(alert => normalizeInsightText(alert) !== liveHeadline) || alerts[0];
};

const buildInsightCards = (commuteData, selectedRoute) => {
  const cards = [];
  const seen = new Set();
  const addCard = (label, text) => {
    const normalized = normalizeInsightText(text);
    if (!normalized || seen.has(normalized)) return;
    seen.add(normalized);
    cards.push({ label, text });
  };

  if (selectedRoute) {
    addCard(
      'Route insight',
      `${selectedRoute.name} is selected with an ETA of ${selectedRoute.etaMinutes} min for ${formatTrafficWindow(selectedRoute).toLowerCase()}.`
    );
  }

  addCard('Weather insight', describeWeatherImpact(commuteData?.weatherForecast?.combined));
  seen.add(normalizeInsightText(commuteData?.live?.headline));
  seen.add(normalizeInsightText(getPrimaryAlert(commuteData)));

  (commuteData?.alerts || []).forEach(alert => addCard('Alert', alert));

  if (!cards.length) {
    addCard('Insight', 'Run a commute forecast to see route, traffic, and weather insights.');
  }

  return cards;
};

const getInsightTone = label => {
  const normalized = normalizeInsightText(label);
  if (normalized.includes('alert')) return 'alert';
  if (normalized.includes('weather')) return 'weather';
  if (normalized.includes('route')) return 'route';
  return 'insight';
};

const InsightIcon = ({ label }) => {
  const tone = getInsightTone(label);

  if (tone === 'alert') return <AlertTriangleIcon />;
  if (tone === 'weather') return <WeatherMiniIcon type="weather" className="h-5 w-5" />;
  if (tone === 'route') return <RouteNodeIcon />;
  return <SparklesIcon />;
};

const getWeatherPlaceRole = location => {
  if (location?.role === 'origin') return 'Origin';
  if (location?.role === 'destination') return 'Destination';
  return 'Selected place';
};

const getWeatherIconToneClass = value => {
  const key = String(value || '').toLowerCase();
  if (key.includes('rain') || key.includes('storm') || key.includes('sleet')) return 'weather-icon-danger';
  if (key.includes('clear')) return 'weather-icon-clear';
  if (key.includes('cloud') || key.includes('fog')) return 'weather-icon-cloud';
  return 'weather-icon-default';
};

const RouteMetric = ({ label, value, tone = 'default' }) => {
  const toneClasses = {
    default: 'route-metric-default bg-slate-950/70 text-white',
    blue: 'route-metric-blue bg-blue-500/10 text-blue-200',
    green: 'route-metric-green bg-emerald-500/10 text-emerald-200',
    amber: 'route-metric-amber bg-amber-500/10 text-amber-200',
    rose: 'route-metric-rose bg-rose-500/10 text-rose-200'
  };
  const riskTone = tone === 'rose' ? 'high' : tone === 'amber' ? 'medium' : tone === 'green' ? 'low' : null;

  return (
    <div className={`route-metric-card rounded-2xl border border-slate-800 p-3 ${toneClasses[tone] || toneClasses.default}`}>
      <div className="route-metric-heading">
        {tone === 'blue' && <ClockIcon className="h-3.5 w-3.5" />}
        {riskTone && <RiskLevelIcon tone={riskTone} className="h-3.5 w-3.5" />}
        <p className="text-xs uppercase tracking-[0.18em] text-slate-500">{label}</p>
      </div>
      <p className="route-metric-value mt-1 text-lg font-semibold">{value}</p>
    </div>
  );
};

const WeatherCurrentCard = ({ location }) => {
  const current = location.current || {};
  const placeRole = getWeatherPlaceRole(location);
  const iconToneClass = getWeatherIconToneClass(current.iconKey || current.condition);

  return (
    <div className="weather-card weather-current-card rounded-3xl border border-slate-800 bg-slate-950/80 p-4">
      <div className="weather-card-header flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="weather-card-title text-sm text-slate-400">{placeRole}</p>
          <p className="weather-card-kicker mt-1 text-xs uppercase tracking-[0.18em] text-slate-500">{location.label}</p>
          <p className="weather-card-condition mt-2 text-lg font-semibold text-white">{current.condition || 'Weather unavailable'}</p>
          <p className="weather-card-address mt-2 text-sm leading-5 text-slate-400">{location.address}</p>
        </div>
        <div className={`section-icon section-icon--weather shrink-0 ${iconToneClass}`}>
          <WeatherMiniIcon type={current.iconKey || current.condition} />
        </div>
      </div>
      <div className="weather-card-stats mt-3 grid gap-2 text-sm text-slate-300 sm:grid-cols-2">
        <p className="weather-stat">Temperature: {formatTemperature(current.temperature)}</p>
        <p className="weather-stat">Precipitation: {formatPrecipitation(current.precipitation)}</p>
      </div>
    </div>
  );
};

const WeatherForecastRow = ({ forecast }) => (
  <div className={`weather-forecast-row weather-risk-${getDelayTone(forecast.delayImpactMinutes)} flex items-center justify-between rounded-2xl border border-slate-800 bg-slate-950/80 p-3`}>
    <div className="min-w-0">
      <p className="weather-forecast-time text-sm text-slate-400">{new Date(forecast.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
      <p className="weather-forecast-condition mt-1 text-base font-semibold text-white">{forecast.condition}</p>
      <p className="weather-forecast-risk mt-1 text-xs text-slate-500">
        <span>+{forecast.delayImpactMinutes} min</span>
      </p>
    </div>
    <div className={`section-icon section-icon--weather ${getWeatherIconToneClass(forecast.iconKey || forecast.condition)}`}>
      <WeatherMiniIcon type={forecast.iconKey || forecast.condition} />
    </div>
  </div>
);

const WeatherAtmosphere = ({ weather, source }) => {
  const condition = weather?.condition || 'Weather pending';
  const delay = weather?.delayImpactMinutes ?? 0;
  const delayText = delay > 0 ? `May add about ${delay} min` : 'No weather delay expected';
  const conditionKey = String(weather?.iconKey || condition).toLowerCase();
  const iconToneClass = getWeatherIconToneClass(weather?.iconKey || condition);
  const animationKind = conditionKey.includes('rain') || conditionKey.includes('storm') || conditionKey.includes('sleet')
    ? 'wet'
    : conditionKey.includes('cloud') || conditionKey.includes('fog')
      ? 'cloud'
      : 'clear';

  return (
    <div className={`weather-visual weather-impact-card weather-state-${animationKind} relative overflow-hidden rounded-3xl border border-slate-800 bg-slate-950/80 p-4`}>
      <div className="weather-cloud weather-cloud-one" />
      <div className="weather-cloud weather-cloud-two" />
      <div className="weather-rain">
        <span />
        <span />
        <span />
      </div>
      <div className="weather-visual-content relative z-10 flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="weather-card-title text-sm text-slate-400">Weather signal</p>
          <p className="weather-card-condition mt-1 text-lg font-semibold text-white">{condition}</p>
          <p className="weather-impact-copy mt-1 text-sm text-slate-300">{delayText}</p>
          {source && <p className="weather-card-kicker mt-2 text-xs uppercase tracking-[0.18em] text-slate-500">{source}</p>}
        </div>
        <div className={`weather-impact-icon section-icon section-icon--weather rounded-2xl bg-white/10 p-3 ${iconToneClass}`}>
          <WeatherMiniIcon type={weather?.iconKey || condition} />
        </div>
      </div>
    </div>
  );
};

const SAVED_COMMUTE_KEY = 'commute-live-query';
const SAVED_ROUTES_KEY = 'commute-saved-routes';
const SUGGESTION_MIN_LENGTH = 1;
const SUGGESTION_DEBOUNCE_MS = 50;
const GEOCODE_SUGGESTION_MIN_LENGTH = 1;
const SUGGESTION_CACHE_LIMIT = 80;
const MAX_LOCATION_SUGGESTIONS = 10;

const getLocalDateInputValue = date => {
  const offset = date.getTimezoneOffset();
  const local = new Date(date.getTime() - offset * 60000);
  return local.toISOString().slice(0, 16);
};

const padTimePart = value => String(value).padStart(2, '0');

const parseLocalDateTime = value => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

const formatDepartureSelectorValue = value => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Select departure time';
  return date.toLocaleString([], {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

const getInitialTheme = () => {
  const savedTheme = localStorage.getItem('commute-theme');
  if (savedTheme === 'light' || savedTheme === 'dark') return savedTheme;
  return 'light';
};

const getSavedCommute = () => {
  try {
    return JSON.parse(localStorage.getItem(SAVED_COMMUTE_KEY) || 'null') || {};
  } catch {
    return {};
  }
};

const getSavedRoutes = () => {
  try {
    const routes = JSON.parse(localStorage.getItem(SAVED_ROUTES_KEY) || '[]');
    return Array.isArray(routes) ? routes : [];
  } catch {
    return [];
  }
};

const getRouteStorageId = (routeOrigin, routeDestination) =>
  `${normalizeInsightText(routeOrigin)}|${normalizeInsightText(routeDestination)}`;

const getShortAddressLabel = value => String(value || '').split(',')[0].trim();

const formatSavedRouteLabel = route => {
  const originLabel = getShortAddressLabel(route.origin) || 'Origin';
  const destinationLabel = getShortAddressLabel(route.destination) || 'Destination';
  return `${originLabel} to ${destinationLabel}`;
};

const getInitialDepartureTime = savedDepartureTime => {
  const now = new Date();
  const saved = new Date(savedDepartureTime);
  const max = new Date(now.getTime() + MAX_DEPARTURE_OFFSET_MS);
  if (!Number.isNaN(saved.getTime()) && saved > now && saved <= max) {
    return savedDepartureTime;
  }
  return getLocalDateInputValue(new Date(Date.now() + 5 * 60 * 1000));
};

const getOptionValue = (options, key, fallback) =>
  Object.prototype.hasOwnProperty.call(options, key) ? options[key] : fallback;

const normalizeSuggestionInput = value => String(value || '').trim().replace(/\s+/g, ' ');

const getSuggestionCacheKey = (source, input) => `${source}:${normalizeSuggestionInput(input).toLowerCase()}`;

const shouldUseGeocodeFallback = input =>
  input.length >= GEOCODE_SUGGESTION_MIN_LENGTH || /[,0-9]/.test(input);

const getSuggestionSource = (placesReady, places) => {
  if (placesReady && places?.AutocompleteSuggestion) return 'places-new';
  if (placesReady && places?.AutocompleteService) return 'places-legacy';
  return 'geocode';
};

const DepartureDateTimeInput = forwardRef(function DepartureDateTimeInput({ value, onClick, invalid, describedBy }, ref) {
  return (
    <button
      ref={ref}
      type="button"
      onClick={onClick}
      aria-invalid={invalid}
      aria-describedby={describedBy}
      className={`app-input departure-picker-trigger w-full rounded-2xl border bg-slate-950 px-4 py-3 text-slate-100 outline-none ${invalid ? 'border-rose-400 focus:border-rose-400' : 'border-slate-700 focus:border-cyan-400'}`}
    >
      <span className="departure-picker-trigger-copy">
        <span className="departure-picker-trigger-value">{value || 'Select departure time'}</span>
        <span className="departure-picker-trigger-hint">Choose a date and time</span>
      </span>
      <span className="departure-picker-trigger-caret" aria-hidden="true">
        <CalendarIcon className="h-4 w-4" />
      </span>
    </button>
  );
});

function DepartureDateTimeSelector({
  value,
  min,
  max,
  invalid,
  describedBy,
  onPartialChange,
  onComplete
}) {
  const selectedDate = parseLocalDateTime(value);
  const minDate = parseLocalDateTime(min) || new Date();
  const maxDate = parseLocalDateTime(max) || new Date(Date.now() + MAX_DEPARTURE_OFFSET_MS);
  const displayValue = selectedDate ? formatDepartureSelectorValue(value) : 'Select departure time';

  const isSameDay = (left, right) => (
    left.getFullYear() === right.getFullYear() &&
    left.getMonth() === right.getMonth() &&
    left.getDate() === right.getDate()
  );

  const filterTime = time => {
    const selectedDay = selectedDate || minDate;
    const candidate = new Date(selectedDay);
    candidate.setHours(time.getHours(), time.getMinutes(), 0, 0);

    if (isSameDay(candidate, minDate) && candidate < minDate) return false;
    if (isSameDay(candidate, maxDate) && candidate > maxDate) return false;
    return true;
  };

  const handleChange = date => {
    if (!date || Number.isNaN(date.getTime())) {
      onPartialChange?.();
      return;
    }

    onComplete?.(getLocalDateInputValue(date));
  };

  return (
    <div className="departure-picker-shell">
      <DatePicker
        selected={selectedDate}
        onChange={handleChange}
        minDate={minDate}
        maxDate={maxDate}
        filterTime={filterTime}
        showTimeSelect
        timeIntervals={5}
        dateFormat="EEE, MMM d, h:mm aa"
        placeholderText="Select departure time"
        calendarClassName="departure-datepicker-calendar"
        popperClassName="departure-datepicker-popper"
        popperPlacement="bottom-start"
        customInput={<DepartureDateTimeInput value={displayValue} invalid={invalid} describedBy={describedBy} />}
      />
    </div>
  );
}

function App() {
  const googleMapsApiKey = getGoogleMapsApiKey();
  const savedCommuteRef = useRef(getSavedCommute());
  const [theme, setTheme] = useState(getInitialTheme);
  const [origin, setOrigin] = useState(() => savedCommuteRef.current.origin || '');
  const [destination, setDestination] = useState(() => savedCommuteRef.current.destination || '');
  const [departureTime, setDepartureTime] = useState(() => getInitialDepartureTime(savedCommuteRef.current.departureTime));
  const [departureTimeTouched, setDepartureTimeTouched] = useState(false);
  const [originCoords, setOriginCoords] = useState(() => savedCommuteRef.current.originCoords || null);
  const [destinationCoords, setDestinationCoords] = useState(() => savedCommuteRef.current.destinationCoords || null);
  const [data, setData] = useState(null);
  const [selectedRouteId, setSelectedRouteId] = useState(null);
  const [originSuggestions, setOriginSuggestions] = useState([]);
  const [destinationSuggestions, setDestinationSuggestions] = useState([]);
  const [suggestionsLoading, setSuggestionsLoading] = useState({ origin: false, destination: false });
  const [activeSuggestionField, setActiveSuggestionField] = useState(null);
  const [hasEditedRouteFields, setHasEditedRouteFields] = useState(false);
  const [placesReady, setPlacesReady] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isAutoRefreshing, setIsAutoRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [error, setError] = useState(null);
  const [mapsError, setMapsError] = useState(null);
  const [savedRoutes, setSavedRoutes] = useState(getSavedRoutes);
  const [timeValidationNow, setTimeValidationNow] = useState(() => new Date());
  const placesApiRef = useRef(null);
  const originSessionTokenRef = useRef(null);
  const destinationSessionTokenRef = useRef(null);
  const geocoderRef = useRef(null);
  const legacyAutocompleteServiceRef = useRef(null);
  const suggestionCacheRef = useRef(new Map());
  const suggestionRequestIdsRef = useRef({ origin: 0, destination: 0 });
  const commuteRequestIdRef = useRef(0);

  const minDeparture = getLocalDateInputValue(timeValidationNow);
  const maxDeparture = getLocalDateInputValue(new Date(timeValidationNow.getTime() + MAX_DEPARTURE_OFFSET_MS));
  const departureTimeError = getDepartureTimeError(departureTime, timeValidationNow);
  const visibleDepartureTimeError = departureTimeTouched ? departureTimeError : '';

  useEffect(() => {
    syncPortalAppParam();
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('commute-theme', theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem(SAVED_ROUTES_KEY, JSON.stringify(savedRoutes));
  }, [savedRoutes]);

  useEffect(() => {
    const validationTimer = setInterval(() => {
      setTimeValidationNow(new Date());
    }, 30000);

    return () => clearInterval(validationTimer);
  }, []);

  useEffect(() => {
    if (!googleMapsApiKey) {
      setMapsError('Set VITE_GOOGLE_MAPS_API_KEY in frontend/.env for local development or in the deployment portal variables for the server.');
      return;
    }

    let isMounted = true;
    loadGoogleMapsScript(googleMapsApiKey).then(async () => {
      if (!isMounted) return;
      const places = await loadGoogleMapsLibrary('places');
      const googlePlaces = places || window.google?.maps?.places;
      const hasNewPlacesAutocomplete = Boolean(googlePlaces?.AutocompleteSuggestion && googlePlaces?.AutocompleteSessionToken);
      const hasLegacyPlacesAutocomplete = Boolean(googlePlaces?.AutocompleteService);
      if (!hasNewPlacesAutocomplete && !hasLegacyPlacesAutocomplete) {
        setMapsError(null);
        return;
      }
      placesApiRef.current = googlePlaces;
      originSessionTokenRef.current = googlePlaces.AutocompleteSessionToken ? new googlePlaces.AutocompleteSessionToken() : null;
      destinationSessionTokenRef.current = googlePlaces.AutocompleteSessionToken ? new googlePlaces.AutocompleteSessionToken() : null;
      setPlacesReady(true);
      setMapsError(null);
    }).catch(error => {
      if (isMounted) {
        if (window.google?.maps) {
          setMapsError(null);
          return;
        }
        setMapsError(error.message || 'Google Maps could not load. Check the key in frontend/.env and make sure Maps JavaScript API and Places API are enabled.');
      }
    });
    return () => {
      isMounted = false;
    };
  }, [googleMapsApiKey]);

  const getGoogleGeocoder = () => {
    if (!window.google?.maps?.Geocoder) return null;
    if (!geocoderRef.current) {
      geocoderRef.current = new window.google.maps.Geocoder();
    }
    return geocoderRef.current;
  };

  const getLegacyAutocompleteService = places => {
    if (!places?.AutocompleteService) return null;
    if (!legacyAutocompleteServiceRef.current) {
      legacyAutocompleteServiceRef.current = new places.AutocompleteService();
    }
    return legacyAutocompleteServiceRef.current;
  };

  const cacheSuggestions = (cacheKey, suggestions) => {
    const cache = suggestionCacheRef.current;
    if (cache.has(cacheKey)) cache.delete(cacheKey);
    cache.set(cacheKey, suggestions);

    if (cache.size > SUGGESTION_CACHE_LIMIT) {
      cache.delete(cache.keys().next().value);
    }
  };

  const getCachedSuggestionPreview = (suggestionSource, input) => {
    const normalizedInput = normalizeSuggestionInput(input).toLowerCase();
    if (normalizedInput.length < SUGGESTION_MIN_LENGTH) return [];

    const checkedPrefixes = new Set();
    for (let index = normalizedInput.length - 1; index >= SUGGESTION_MIN_LENGTH; index -= 1) {
      const prefix = normalizedInput.slice(0, index).trim();
      if (prefix.length < SUGGESTION_MIN_LENGTH || checkedPrefixes.has(prefix)) continue;
      checkedPrefixes.add(prefix);

      const cachedSuggestions = suggestionCacheRef.current.get(getSuggestionCacheKey(suggestionSource, prefix));
      if (!cachedSuggestions?.length) continue;

      const matches = cachedSuggestions.filter(suggestion => {
        const searchableText = normalizeSuggestionInput([
          suggestion.primaryText,
          suggestion.secondaryText,
          suggestion.address
        ].filter(Boolean).join(' ')).toLowerCase();
        return searchableText.includes(normalizedInput);
      });

      if (matches.length) return matches;
    }

    return [];
  };

  const geocodeAddress = address =>
    new Promise((resolve, reject) => {
      if (!googleMapsApiKey) {
        reject(new Error('Google Maps API key is missing. Set VITE_GOOGLE_MAPS_API_KEY locally or in deployment variables.'));
        return;
      }

      loadGoogleMapsScript(googleMapsApiKey)
        .then(() => {
          if (!window.google?.maps?.Geocoder) {
            reject(new Error('Google Maps geocoding is not available. Enable Maps JavaScript API for this key.'));
            return;
          }

          const geocoder = getGoogleGeocoder();
          geocoder.geocode({ address }, (results, status) => {
            const result = results?.[0];
            const location = result?.geometry?.location;
            if (status === 'OK' && location) {
              resolve({
                address: result.formatted_address || address,
                coords: {
                  lat: location.lat(),
                  lng: location.lng()
                }
              });
              return;
            }

            reject(new Error(`Could not find coordinates for "${address}". Choose an autocomplete suggestion or enter a more specific address.`));
          });
        })
        .catch(error => {
          reject(new Error(error.message || 'Google Maps could not load. Check the key in frontend/.env and restart the dev server.'));
        });
    });

  const getCoordsFromLocation = location => ({
    lat: typeof location.lat === 'function' ? location.lat() : location.lat,
    lng: typeof location.lng === 'function' ? location.lng() : location.lng
  });

  const fetchGeocodeSuggestions = address =>
    new Promise(resolve => {
      const geocoder = getGoogleGeocoder();
      if (!geocoder) {
        resolve([]);
        return;
      }

      geocoder.geocode({ address }, (results, status) => {
        if (status !== 'OK' || !results?.length) {
          resolve([]);
          return;
        }

        resolve(results.slice(0, MAX_LOCATION_SUGGESTIONS).map(result => ({
          id: result.place_id,
          primaryText: result.formatted_address.split(',')[0],
          secondaryText: result.formatted_address.split(',').slice(1).join(',').trim(),
          address: result.formatted_address,
          coords: getCoordsFromLocation(result.geometry.location)
        })));
      });
    });

  const fetchLegacyPlaceSuggestions = (places, input, sessionToken) =>
    new Promise(resolve => {
      const service = getLegacyAutocompleteService(places);

      if (!service) {
        resolve([]);
        return;
      }

      service.getPlacePredictions({
        input,
        sessionToken
      }, (predictions, status) => {
        if (status !== (places.PlacesServiceStatus?.OK || 'OK') || !predictions?.length) {
          resolve([]);
          return;
        }

        resolve(predictions.slice(0, MAX_LOCATION_SUGGESTIONS).map(prediction => ({
          id: prediction.place_id,
          primaryText: prediction.structured_formatting?.main_text || prediction.description,
          secondaryText: prediction.structured_formatting?.secondary_text || '',
          address: prediction.description,
          placeId: prediction.place_id
        })));
      });
    });

  const fetchModernPlaceSuggestions = async (places, input, sessionToken) => {
    if (!places?.AutocompleteSuggestion) return [];

    const { suggestions } = await places.AutocompleteSuggestion.fetchAutocompleteSuggestions({
      input,
      language: 'en',
      sessionToken
    });

    return suggestions
      .map(suggestion => suggestion.placePrediction)
      .filter(Boolean)
      .map(placePrediction => ({
        id: placePrediction.placeId,
        primaryText: placePrediction.mainText?.text || placePrediction.text?.text,
        secondaryText: placePrediction.secondaryText?.text || '',
        placePrediction
      }));
  };

  const fetchPlaceSuggestions = async (input, type, sessionTokenRef, setSuggestions) => {
    const places = placesApiRef.current;
    const trimmedInput = normalizeSuggestionInput(input);
    const requestId = (suggestionRequestIdsRef.current[type] || 0) + 1;
    suggestionRequestIdsRef.current[type] = requestId;

    const applySuggestions = suggestions => {
      if (suggestionRequestIdsRef.current[type] === requestId) {
        setSuggestions(suggestions);
      }
    };

    const setFieldLoading = isLoading => {
      if (suggestionRequestIdsRef.current === undefined || suggestionRequestIdsRef.current[type] === requestId) {
        setSuggestionsLoading(current => ({ ...current, [type]: isLoading }));
      }
    };

    if (trimmedInput.length < SUGGESTION_MIN_LENGTH) {
      setSuggestions([]);
      setFieldLoading(false);
      return;
    }

    const suggestionSource = getSuggestionSource(placesReady, places);
    const cacheKey = getSuggestionCacheKey(suggestionSource, trimmedInput);
    if (suggestionCacheRef.current.has(cacheKey)) {
      applySuggestions(suggestionCacheRef.current.get(cacheKey));
      setFieldLoading(false);
      return;
    }

    const cachedPreview = getCachedSuggestionPreview(suggestionSource, trimmedInput);
    if (cachedPreview.length) {
      applySuggestions(cachedPreview);
    }

    const cacheAndApplySuggestions = suggestions => {
      if (suggestions.length) {
        cacheSuggestions(cacheKey, suggestions);
      }
      applySuggestions(suggestions);
    };

    setFieldLoading(true);

    try {
      if (placesReady && places?.AutocompleteSessionToken && !sessionTokenRef.current) {
        sessionTokenRef.current = new places.AutocompleteSessionToken();
      }

      if (placesReady && places?.AutocompleteSuggestion) {
        try {
          const placeSuggestions = await fetchModernPlaceSuggestions(places, trimmedInput, sessionTokenRef.current);
          if (placeSuggestions.length) {
            cacheAndApplySuggestions(placeSuggestions);
            return;
          }
        } catch {
          // Fall back to the legacy Places autocomplete service.
        }
      }

      if (placesReady && places?.AutocompleteService) {
        const legacySuggestions = await fetchLegacyPlaceSuggestions(places, trimmedInput, sessionTokenRef.current);
        if (legacySuggestions.length) {
          cacheAndApplySuggestions(legacySuggestions);
          return;
        }
      }

      if (!shouldUseGeocodeFallback(trimmedInput)) {
        cacheAndApplySuggestions([]);
        return;
      }

      cacheAndApplySuggestions(await fetchGeocodeSuggestions(trimmedInput));
    } catch {
      if (!shouldUseGeocodeFallback(trimmedInput)) {
        cacheAndApplySuggestions([]);
        return;
      }
      cacheAndApplySuggestions(await fetchGeocodeSuggestions(trimmedInput));
    } finally {
      setFieldLoading(false);
    }
  };

  const selectPlaceSuggestion = async (suggestion, type) => {
    const places = placesApiRef.current;
    if (!suggestion) return;

    try {
      let address = suggestion.address;
      let coords = suggestion.coords;

      if (suggestion.placePrediction && places) {
        const place = suggestion.placePrediction.toPlace();
        await place.fetchFields({
          fields: ['displayName', 'formattedAddress', 'location']
        });
        address = place.formattedAddress || place.displayName || suggestion.primaryText;
        coords = place.location ? getCoordsFromLocation(place.location) : null;
      }

      if (!address) return;

      if (type === 'origin') {
        setHasEditedRouteFields(true);
        setOrigin(address);
        setOriginCoords(coords);
        setOriginSuggestions([]);
        setSuggestionsLoading(current => ({ ...current, origin: false }));
        if (places?.AutocompleteSessionToken) {
          originSessionTokenRef.current = new places.AutocompleteSessionToken();
        }
        return;
      }

      setHasEditedRouteFields(true);
      setDestination(address);
      setDestinationCoords(coords);
      setDestinationSuggestions([]);
      setSuggestionsLoading(current => ({ ...current, destination: false }));
      if (places?.AutocompleteSessionToken) {
        destinationSessionTokenRef.current = new places.AutocompleteSessionToken();
      }
    } catch (err) {
      setError('Unable to read that place suggestion. Try another suggestion or type the full address.');
    }
  };

  const handleSuggestionBlur = (type, setSuggestions) => {
    setTimeout(() => {
      setSuggestions([]);
      setActiveSuggestionField(currentField => (currentField === type ? null : currentField));
    }, 150);
  };

  const resolveLocation = async (label, address, coords) => {
    const trimmedAddress = address.trim();
    if (!trimmedAddress) {
      throw new Error(`${label} is required.`);
    }
    if (coords) {
      return { address: trimmedAddress, coords };
    }
    return geocodeAddress(trimmedAddress);
  };

  const saveCurrentRoute = () => {
    const trimmedOrigin = origin.trim();
    const trimmedDestination = destination.trim();
    if (!trimmedOrigin || !trimmedDestination) {
      setError('Enter origin and destination before saving a route.');
      return;
    }

    const savedRoute = {
      id: getRouteStorageId(trimmedOrigin, trimmedDestination),
      origin: trimmedOrigin,
      destination: trimmedDestination,
      originCoords,
      destinationCoords,
      savedAt: new Date().toISOString()
    };

    setSavedRoutes(prev => [
      savedRoute,
      ...prev.filter(route => route.id !== savedRoute.id)
    ]);
    setError(null);
  };

  const useSavedRoute = route => {
    setHasEditedRouteFields(true);
    setOrigin(route.origin);
    setDestination(route.destination);
    setOriginCoords(route.originCoords || null);
    setDestinationCoords(route.destinationCoords || null);
    setData(null);
    setSelectedRouteId(null);
    setLastUpdated(null);
    setError(null);
    setOriginSuggestions([]);
    setDestinationSuggestions([]);
    setActiveSuggestionField(null);
  };

  const clearPersistedDepartureTime = () => {
    if (!Object.prototype.hasOwnProperty.call(savedCommuteRef.current || {}, 'departureTime')) return;

    const { departureTime: _previousDepartureTime, ...nextSavedCommute } = savedCommuteRef.current;
    savedCommuteRef.current = nextSavedCommute;

    if (Object.keys(nextSavedCommute).length) {
      localStorage.setItem(SAVED_COMMUTE_KEY, JSON.stringify(nextSavedCommute));
      return;
    }

    localStorage.removeItem(SAVED_COMMUTE_KEY);
  };

  const handleDepartureTimePartialChange = () => {
    clearPersistedDepartureTime();
    setDepartureTime('');
    setDepartureTimeTouched(false);
    setTimeValidationNow(new Date());
  };

  const handleDepartureTimeComplete = nextDepartureTime => {
    clearPersistedDepartureTime();
    setDepartureTime(nextDepartureTime);
    setDepartureTimeTouched(true);
    setTimeValidationNow(new Date());
  };

  const removeSavedRoute = routeId => {
    setSavedRoutes(prev => prev.filter(route => route.id !== routeId));
  };

  const fetchCommute = async (event, options = {}) => {
    if (event?.preventDefault) event.preventDefault();
    const isSilentRefresh = options.silent === true;
    const requestOrigin = getOptionValue(options, 'origin', origin);
    const requestDestination = getOptionValue(options, 'destination', destination);
    const requestOriginCoords = getOptionValue(options, 'originCoords', originCoords);
    const requestDestinationCoords = getOptionValue(options, 'destinationCoords', destinationCoords);
    const requestDepartureTime = getOptionValue(options, 'departureTime', departureTime);

    if (!requestOrigin.trim() || !requestDestination.trim()) {
      if (!isSilentRefresh) setError('Enter origin and destination to start live commute updates.');
      return;
    }

    if (!isSilentRefresh) setHasEditedRouteFields(true);

    const departureValidationError = getDepartureTimeError(requestDepartureTime);
    if (departureValidationError) {
      if (!isSilentRefresh) setDepartureTimeTouched(true);
      if (!isSilentRefresh) setError(departureValidationError);
      return;
    }

    const requestId = commuteRequestIdRef.current + 1;
    commuteRequestIdRef.current = requestId;

    if (!isSilentRefresh) {
      setIsLoading(true);
      setError(null);
    } else {
      setIsAutoRefreshing(true);
    }

    try {
      const [resolvedOrigin, resolvedDestination] = await Promise.all([
        resolveLocation('Origin', requestOrigin, requestOriginCoords),
        resolveLocation('Destination', requestDestination, requestDestinationCoords)
      ]);

      if (commuteRequestIdRef.current !== requestId) return;

      if (resolvedOrigin.address !== requestOrigin) setOrigin(resolvedOrigin.address);
      if (resolvedDestination.address !== requestDestination) setDestination(resolvedDestination.address);
      setOriginCoords(resolvedOrigin.coords);
      setDestinationCoords(resolvedDestination.coords);

      const params = new URLSearchParams({
        origin: resolvedOrigin.address,
        destination: resolvedDestination.address,
        departureTime: requestDepartureTime
      });
      params.set('originLat', resolvedOrigin.coords.lat);
      params.set('originLng', resolvedOrigin.coords.lng);
      params.set('destinationLat', resolvedDestination.coords.lat);
      params.set('destinationLng', resolvedDestination.coords.lng);

      const response = await fetch(withPortalAppParam(`/api/commute?${params.toString()}`));
      if (!response.ok) {
        const details = await response.json().catch(() => null);
        throw new Error(details?.errors?.join(', ') || details?.error || 'Failed to fetch commute data');
      }
      const result = await response.json();
      if (commuteRequestIdRef.current !== requestId) return;

      const resultWithSelectedTime = {
        ...result,
        departureTime: requestDepartureTime,
        live: result.live ? {
          ...result.live,
          departureTime: requestDepartureTime
        } : result.live
      };

      setData(resultWithSelectedTime);
      setSelectedRouteId(resultWithSelectedTime.bestRoute?.id || resultWithSelectedTime.recommendedRoutes?.[0]?.id || null);
      setLastUpdated(resultWithSelectedTime.live?.generatedAt || new Date().toISOString());
      const nextSavedCommute = {
        origin: resolvedOrigin.address,
        destination: resolvedDestination.address,
        departureTime: requestDepartureTime,
        originCoords: resolvedOrigin.coords,
        destinationCoords: resolvedDestination.coords
      };
      savedCommuteRef.current = nextSavedCommute;
      localStorage.setItem(SAVED_COMMUTE_KEY, JSON.stringify(nextSavedCommute));
    } catch (err) {
      if (commuteRequestIdRef.current === requestId && !isSilentRefresh) setError(err.message || 'Unable to load data');
    } finally {
      if (commuteRequestIdRef.current === requestId) {
        if (!isSilentRefresh) setIsLoading(false);
        setIsAutoRefreshing(false);
      }
    }
  };

  const handleSwapLocations = () => {
    const nextOrigin = destination;
    const nextDestination = origin;
    const nextOriginCoords = destinationCoords;
    const nextDestinationCoords = originCoords;

    setHasEditedRouteFields(true);
    setOrigin(nextOrigin);
    setDestination(nextDestination);
    setOriginCoords(nextOriginCoords);
    setDestinationCoords(nextDestinationCoords);
    setOriginSuggestions([]);
    setDestinationSuggestions([]);
    setActiveSuggestionField(null);
    setSelectedRouteId(null);
    setError(null);

    if (nextOrigin.trim() && nextDestination.trim()) {
      fetchCommute(null, {
        origin: nextOrigin,
        destination: nextDestination,
        originCoords: nextOriginCoords,
        destinationCoords: nextDestinationCoords
      });
    }
  };

  const handleResetData = () => {
    const places = placesApiRef.current;

    commuteRequestIdRef.current += 1;
    suggestionRequestIdsRef.current.origin += 1;
    suggestionRequestIdsRef.current.destination += 1;
    savedCommuteRef.current = {};
    localStorage.removeItem(SAVED_COMMUTE_KEY);

    setOrigin('');
    setDestination('');
    setHasEditedRouteFields(false);
    setDepartureTime('');
    setDepartureTimeTouched(false);
    setTimeValidationNow(new Date());
    setOriginCoords(null);
    setDestinationCoords(null);
    setData(null);
    setSelectedRouteId(null);
    setOriginSuggestions([]);
    setDestinationSuggestions([]);
    setActiveSuggestionField(null);
    setLastUpdated(null);
    setError(null);
    setMapsError(null);
    setIsLoading(false);
    setIsAutoRefreshing(false);

    if (places?.AutocompleteSessionToken) {
      originSessionTokenRef.current = new places.AutocompleteSessionToken();
      destinationSessionTokenRef.current = new places.AutocompleteSessionToken();
    }
  };

  useEffect(() => {
    if (origin && destination && originCoords && destinationCoords) {
      fetchCommute(null, { silent: true });
    }
  }, []);

  useEffect(() => {
    if (!data?.live?.refreshIntervalMs || !originCoords || !destinationCoords) return undefined;

    const refreshInterval = setInterval(() => {
      fetchCommute(null, { silent: true });
    }, data.live.refreshIntervalMs);

    return () => clearInterval(refreshInterval);
  }, [
    data?.live?.refreshIntervalMs,
    origin,
    destination,
    departureTime,
    originCoords?.lat,
    originCoords?.lng,
    destinationCoords?.lat,
    destinationCoords?.lng
  ]);

  useEffect(() => {
    if (activeSuggestionField !== 'origin') {
      suggestionRequestIdsRef.current.origin += 1;
      setOriginSuggestions([]);
      setSuggestionsLoading(current => ({ ...current, origin: false }));
      return undefined;
    }
    const timeout = setTimeout(() => {
      fetchPlaceSuggestions(origin, 'origin', originSessionTokenRef, setOriginSuggestions);
    }, SUGGESTION_DEBOUNCE_MS);
    return () => {
      clearTimeout(timeout);
      suggestionRequestIdsRef.current.origin += 1;
    };
  }, [origin, placesReady, activeSuggestionField]);

  useEffect(() => {
    if (activeSuggestionField !== 'destination') {
      suggestionRequestIdsRef.current.destination += 1;
      setDestinationSuggestions([]);
      setSuggestionsLoading(current => ({ ...current, destination: false }));
      return undefined;
    }
    const timeout = setTimeout(() => {
      fetchPlaceSuggestions(destination, 'destination', destinationSessionTokenRef, setDestinationSuggestions);
    }, SUGGESTION_DEBOUNCE_MS);
    return () => {
      clearTimeout(timeout);
      suggestionRequestIdsRef.current.destination += 1;
    };
  }, [destination, placesReady, activeSuggestionField]);

  const selectedRoute = data?.recommendedRoutes?.find(route => route.id === selectedRouteId) || data?.bestRoute;
  const isLightTheme = theme === 'light';
  const liveUpdatedLabel = lastUpdated ? new Date(lastUpdated).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : null;
  const weatherLocations = data?.weatherForecast?.locations?.length
    ? data.weatherForecast.locations.map(location => ({
        ...location,
        address:
          location.role === 'origin'
            ? origin
            : location.role === 'destination'
              ? destination
              : origin || destination
      }))
    : [
        data?.weatherForecast?.origin && { ...data.weatherForecast.origin, role: 'origin', label: 'Origin', address: origin },
        data?.weatherForecast?.destination && { ...data.weatherForecast.destination, role: 'destination', label: 'Destination', address: destination }
      ].filter(Boolean);
  const commuteWeatherLocation =
    weatherLocations.find(location => location.current?.condition === data?.weatherForecast?.combined?.condition) ||
    weatherLocations[0];
  const forecastRows = commuteWeatherLocation?.forecast || data?.weatherForecast?.fallback || [];
  const primaryAlert = getPrimaryAlert(data);
  const insightCards = buildInsightCards(data, selectedRoute);
  const leaveTimeSuggestions = buildLeaveTimeSuggestions(selectedRoute, data);
  const routeOriginLabel = getShortAddressLabel(origin) || 'Origin';
  const routeDestinationLabel = getShortAddressLabel(destination) || 'Destination';
  const futureWeatherSourceLabel = commuteWeatherLocation
    ? `${getWeatherPlaceRole(commuteWeatherLocation)}: ${commuteWeatherLocation.label || commuteWeatherLocation.address || 'Selected place'}`
    : null;
  const selectedTrafficTone = selectedRoute ? getRiskTone(selectedRoute.delayRisk) : 'low';
  const selectedAdviceTone = selectedRoute ? getRiskTone(selectedRoute.delayRisk) : 'low';
  const shouldShowCurrentLocationMap = !data && (!hasEditedRouteFields || (!origin.trim() && !destination.trim()));
  const hasDataToReset = Boolean(
    origin.trim() ||
    destination.trim() ||
    departureTime ||
    originCoords ||
    destinationCoords ||
    data ||
    selectedRouteId ||
    lastUpdated ||
    error ||
    mapsError ||
    originSuggestions.length ||
    destinationSuggestions.length
  );
  const renderPlaceSuggestions = (suggestions, type) => {
    const isLoading = suggestionsLoading[type];
    if (!suggestions.length && !isLoading) return null;

    return (
      <div className="place-suggestion-list absolute left-0 right-0 top-full z-50 mt-2 max-h-80 overflow-y-auto rounded-2xl shadow-2xl">
        {isLoading && (
          <div className="place-suggestion-loading">
            <span className="place-suggestion-spinner" aria-hidden="true" />
            <span>Loading suggestions...</span>
          </div>
        )}
        {suggestions.map(suggestion => (
          <button
            key={suggestion.id || `${type}-${suggestion.primaryText}-${suggestion.secondaryText}`}
            type="button"
            onMouseDown={event => event.preventDefault()}
            onClick={() => selectPlaceSuggestion(suggestion, type)}
            className="place-suggestion-option block w-full px-4 py-3 text-left first:border-t-0"
          >
            <span className="place-suggestion-primary block text-sm font-semibold">{suggestion.primaryText}</span>
            {suggestion.secondaryText && (
              <span className="place-suggestion-secondary mt-1 block text-xs">{suggestion.secondaryText}</span>
            )}
          </button>
        ))}
      </div>
    );
  };

  return (
    <div className={`app-shell min-h-screen text-slate-100 ${isLightTheme ? 'theme-light bg-slate-50' : 'theme-dark bg-slate-950'}`}>
      <div className="app-frame mx-auto max-w-7xl">
        <header className="app-topbar border border-slate-800 bg-slate-900/80 shadow-glow">
          <div className="app-header-map" aria-hidden="true">
            <svg className="app-header-map-svg" viewBox="0 0 1200 190" preserveAspectRatio="none">
              <path className="app-map-road app-map-road-main" d="M-90 118C90 98 210 122 356 100C486 80 560 126 710 112C870 96 980 126 1290 86" />
              <path className="app-map-road app-map-road-cross" d="M260 228C320 162 382 92 474-30" />
              <path className="app-map-road app-map-road-cross" d="M972 224C914 166 842 90 728-32" />
              <path className="app-map-road-center" d="M-90 118C90 98 210 122 356 100C486 80 560 126 710 112C870 96 980 126 1290 86" />
              <path className="app-map-road-center app-map-road-center-cross" d="M260 228C320 162 382 92 474-30" />
              <path className="app-map-road-center app-map-road-center-cross" d="M972 224C914 166 842 90 728-32" />
              <g className="app-map-office app-map-office-destination" transform="translate(1046 82)">
                <path className="app-map-office-shell" d="M0 68V14a6 6 0 0 1 6-6h34a6 6 0 0 1 6 6v54" />
                <path className="app-map-office-base" d="M-10 68h66" />
                <path className="app-map-office-window" d="M10 21h6M29 21h6M10 34h6M29 34h6M10 47h25" />
                <text className="app-map-office-label" x="23" y="43" textAnchor="middle">OFFICE</text>
              </g>
              <g className="app-map-traffic app-map-traffic-one" transform="translate(610 116)">
                <path className="app-map-traffic-post" d="M0 5v28" />
                <rect className="app-map-traffic-shell" x="-7" y="-27" width="14" height="34" rx="7" />
                <circle className="app-map-signal app-map-signal-red" cx="0" cy="-18" r="3" />
                <circle className="app-map-signal app-map-signal-amber" cx="0" cy="-10" r="3" />
                <circle className="app-map-signal app-map-signal-green" cx="0" cy="-2" r="3" />
              </g>
              <g className="app-map-traffic app-map-traffic-two" transform="translate(872 86)">
                <path className="app-map-traffic-post" d="M0 5v24" />
                <rect className="app-map-traffic-shell" x="-6" y="-25" width="12" height="30" rx="6" />
                <circle className="app-map-signal app-map-signal-red" cx="0" cy="-17" r="2.7" />
                <circle className="app-map-signal app-map-signal-amber" cx="0" cy="-10" r="2.7" />
                <circle className="app-map-signal app-map-signal-green" cx="0" cy="-3" r="2.7" />
              </g>
              <path className="app-map-route" d="M58 78C166 58 282 76 392 116C510 160 626 170 748 144C888 114 990 176 1148 142" />
              <g className="app-map-pin" transform="translate(392 116)">
                <path d="M0-24c10.5 0 19 8.3 19 18.5C19 8 0 24 0 24S-19 8-19-5.5C-19-15.7-10.5-24 0-24Z" />
                <circle r="6" />
              </g>
              <g className="app-map-pin app-map-pin-alt" transform="translate(748 144)">
                <path d="M0-24c10.5 0 19 8.3 19 18.5C19 8 0 24 0 24S-19 8-19-5.5C-19-15.7-10.5-24 0-24Z" />
                <circle r="6" />
              </g>
              <g className="app-map-pin" transform="translate(1148 142)">
                <path d="M0-24c10.5 0 19 8.3 19 18.5C19 8 0 24 0 24S-19 8-19-5.5C-19-15.7-10.5-24 0-24Z" />
                <circle r="6" />
              </g>
              <g className="app-header-car">
                <animateMotion
                  dur="18s"
                  repeatCount="indefinite"
                  rotate="auto"
                  path="M58 78C166 58 282 76 392 116C510 160 626 170 748 144C888 114 990 176 1148 142"
                />
                <g className="app-header-car-shape" transform="translate(-22 -20) scale(1.28)">
                  <path className="app-header-car-shadow" d="M7 24.5h29" />
                  <path className="app-header-car-body" d="M5.5 18.2h3.1l3-6.1A4 4 0 0 1 15.2 10h11.2a4 4 0 0 1 3.4 1.9l3.8 6.3h3.1a3.5 3.5 0 0 1 3.5 3.5v1H4v-2.8a1.7 1.7 0 0 1 1.5-1.7Z" />
                  <path className="app-header-car-window" d="M13.8 17.4 16 12.9h5.4v4.5h-7.6Z" />
                  <path className="app-header-car-window" d="M23.5 17.4v-4.5h3.1a2 2 0 0 1 1.7 0.9l2.2 3.6h-7Z" />
                  <circle className="app-header-car-wheel" cx="13.1" cy="23" r="3" />
                  <circle className="app-header-car-wheel" cx="31" cy="23" r="3" />
                  <circle className="app-header-car-hub" cx="13.1" cy="23" r="1.2" />
                  <circle className="app-header-car-hub" cx="31" cy="23" r="1.2" />
                  <path className="app-header-car-light" d="M36.2 19.3h2.4" />
                </g>
              </g>
            </svg>
          </div>
          <div className="app-topbar-inner flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div className="app-hero-copy">
              <div className="app-brand-row">
                <span className="app-brand-icon">
                  <OfficeTravelIcon className="h-6 w-6" />
                </span>
                <h1 className="app-brand-text text-xs uppercase tracking-[0.28em] text-cyan-300">CommuteIQ</h1>
              </div>
              <p className="app-brand-tag app-brand-title">{'\u00a0'}Smart Commute Planner</p>
              <p className="app-subtitle mt-3 max-w-3xl">Predict route congestion, compare alternatives, and see weather risk before you leave.</p>
            </div>
            <div className="app-topbar-actions">
              <div className="app-signal-tabs grid grid-cols-3 gap-2 text-center text-xs text-slate-400">
                <span className="app-signal-tab rounded-2xl border border-slate-800 bg-slate-950/70 px-3 py-2">
                  <RouteNodeIcon className="h-4 w-4" />
                  Traffic
                </span>
                <span className="app-signal-tab rounded-2xl border border-slate-800 bg-slate-950/70 px-3 py-2">
                  <WeatherMiniIcon type="weather" className="h-4 w-4" />
                  Weather
                </span>
                <span className="app-signal-tab rounded-2xl border border-slate-800 bg-slate-950/70 px-3 py-2">
                  <AlertTriangleIcon className="h-4 w-4" />
                  Alerts
                </span>
              </div>
              <button
                type="button"
                onClick={() => setTheme(isLightTheme ? 'dark' : 'light')}
                aria-label={`Switch to ${isLightTheme ? 'dark' : 'light'} mode`}
                title={`Switch to ${isLightTheme ? 'dark' : 'light'} mode`}
                className="theme-toggle-button inline-flex h-11 w-11 items-center justify-center rounded-full transition"
              >
                <ThemeToggleIcon isLightTheme={isLightTheme} />
              </button>
            </div>
          </div>
        </header>

        <main className="app-content dashboard-content space-y-4">
          <section className="app-card commute-dashboard-panel rounded-3xl border border-slate-800 bg-slate-900/80 p-5 shadow-glow">
            <div className="commute-dashboard-top">
              <div className="commute-dashboard-copy">
                <div className="commute-dashboard-kicker">
                  <span>CommuteIQ</span>
                  {data?.live && (
                    <span className="dashboard-live-pill">{isAutoRefreshing ? 'Refreshing' : 'Live'}</span>
                  )}
                  {data?.recommendedRoutes?.length > 0 && (
                    <span>{data.recommendedRoutes.length} routes</span>
                  )}
                  {liveUpdatedLabel && (
                    <span>Updated {liveUpdatedLabel}</span>
                  )}
                </div>
                {data && selectedRoute ? (
                  <h2 className="commute-dashboard-title commute-dashboard-route-title">
                    <span>{routeOriginLabel}</span>
                    <span className="commute-route-arrow" aria-label="to">
                      <ToArrowIcon className="h-4 w-4" />
                    </span>
                    <span>{routeDestinationLabel}</span>
                  </h2>
                ) : (
                  <h2 className="commute-dashboard-title">Plan your commute</h2>
                )}
              </div>

              {selectedRoute && (
                <div className="commute-dashboard-metrics">
                  <div className="dashboard-metric dashboard-metric-blue">
                    <span>ETA</span>
                    <strong>{selectedRoute.etaMinutes} min</strong>
                    <em>{formatTrafficWindow(selectedRoute)}</em>
                  </div>
                  <div className={`dashboard-metric dashboard-metric-${selectedTrafficTone}`}>
                    <span>Traffic</span>
                    <strong>{selectedRoute.congestionLevel}</strong>
                    <em>{selectedRoute.trafficDelayMinutes > 0 ? `+${selectedRoute.trafficDelayMinutes} min` : '+0 min'}</em>
                  </div>
                  <div className={`dashboard-metric dashboard-metric-${selectedTrafficTone}`}>
                    <span>Delay risk</span>
                    <strong>{selectedRoute.delayRisk}</strong>
                    <em>{formatTrafficWindow(selectedRoute)}</em>
                  </div>
                  <div className="dashboard-metric dashboard-metric-weather">
                    <span>Weather</span>
                    <strong>+{selectedRoute.weatherImpactMinutes} min</strong>
                    <em>{selectedRoute.weatherCondition}</em>
                  </div>
                  <div className="dashboard-metric dashboard-metric-violet">
                    <span>Distance</span>
                    <strong>{selectedRoute.distanceKm.toFixed(1)} km</strong>
                    <em>{selectedRoute.type}</em>
                  </div>
                </div>
              )}
            </div>

            <form onSubmit={fetchCommute} className="commute-dashboard-form">
              <label className="space-y-2">
                <span className="text-sm uppercase tracking-[0.2em] text-slate-400">Origin</span>
                <div className="relative">
                  <input
                    value={origin}
                    onFocus={() => setActiveSuggestionField('origin')}
                    onChange={e => {
                      setHasEditedRouteFields(true);
                      setOrigin(e.target.value);
                      setOriginCoords(null);
                    }}
                    onBlur={() => handleSuggestionBlur('origin', setOriginSuggestions)}
                    placeholder="Search start address"
                    className="app-input w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none focus:border-cyan-400"
                  />
                  {renderPlaceSuggestions(originSuggestions, 'origin')}
                </div>
              </label>

              <div className="commute-dashboard-swap">
                <button
                  type="button"
                  onClick={handleSwapLocations}
                  disabled={isLoading || (!origin.trim() && !destination.trim())}
                  aria-label="Swap origin and destination"
                  title="Swap origin and destination"
                  className="swap-route-button inline-flex items-center justify-center rounded-full border border-slate-700 bg-slate-950 text-cyan-300 transition hover:border-cyan-400 hover:bg-slate-900 focus:border-cyan-400 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <SwapLocationsIcon />
                </button>
              </div>

              <label className="space-y-2">
                <span className="text-sm uppercase tracking-[0.2em] text-slate-400">Destination</span>
                <div className="relative">
                  <input
                    value={destination}
                    onFocus={() => setActiveSuggestionField('destination')}
                    onChange={e => {
                      setHasEditedRouteFields(true);
                      setDestination(e.target.value);
                      setDestinationCoords(null);
                    }}
                    onBlur={() => handleSuggestionBlur('destination', setDestinationSuggestions)}
                    placeholder="Search destination"
                    className="app-input w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none focus:border-cyan-400"
                  />
                  {renderPlaceSuggestions(destinationSuggestions, 'destination')}
                </div>
              </label>

              <div className="commute-dashboard-departure space-y-2">
                <span className="text-sm uppercase tracking-[0.2em] text-slate-400">Depart</span>
                <DepartureDateTimeSelector
                  value={departureTime}
                  min={minDeparture}
                  max={maxDeparture}
                  invalid={Boolean(visibleDepartureTimeError)}
                  describedBy={visibleDepartureTimeError ? 'departure-time-error' : undefined}
                  onPartialChange={handleDepartureTimePartialChange}
                  onComplete={handleDepartureTimeComplete}
                />
                <p
                  id="departure-time-error"
                  aria-hidden={!visibleDepartureTimeError}
                  className={`departure-time-feedback text-xs text-rose-300 ${visibleDepartureTimeError ? '' : 'departure-time-feedback-empty'}`}
                >
                  {visibleDepartureTimeError}
                </p>
              </div>

              <div className="commute-dashboard-actions">
                <button
                  type="button"
                  onClick={handleResetData}
                  disabled={!hasDataToReset}
                  aria-label="Reset commute data"
                  title="Reset commute data"
                  className="form-action-button form-action-button--reset reset-data-button dashboard-reset-button inline-flex items-center justify-center gap-2 text-sm font-semibold"
                >
                  <ResetDataIcon />
                </button>
                <button
                  type="button"
                  onClick={saveCurrentRoute}
                  className="save-route-button dashboard-save-button inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm font-semibold text-slate-100 transition hover:border-cyan-400"
                >
                  <BookmarkIcon className="h-4 w-4" />
                  Save
                </button>
                <button type="submit" className="primary-action-button dashboard-update-button inline-flex items-center justify-center gap-2 rounded-2xl bg-cyan-500 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400">
                  <SparklesIcon className="h-4 w-4" />
                  <span>{isLoading ? 'Refreshing...' : 'Update Forecast'}</span>
                </button>
              </div>
            </form>

            {savedRoutes.length > 0 && (
              <div className="saved-routes-panel mt-4">
                <div className="saved-routes-heading">
                  <span className="section-icon section-icon--route">
                    <BookmarkIcon className="h-4 w-4" />
                  </span>
                  <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Saved routes</p>
                </div>
                <div className="saved-routes-list">
                  {savedRoutes.map(route => (
                    <div key={route.id} className="saved-route-chip">
                      <button
                        type="button"
                        onClick={() => useSavedRoute(route)}
                        className="saved-route-select"
                        title={formatSavedRouteLabel(route)}
                      >
                        {formatSavedRouteLabel(route)}
                      </button>
                      <button
                        type="button"
                        onClick={() => removeSavedRoute(route.id)}
                        aria-label={`Remove ${formatSavedRouteLabel(route)}`}
                        title="Remove saved route"
                        className="saved-route-remove"
                      >
                        <XIcon />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>

          {mapsError && data && selectedRoute && (
            <div className="app-notice rounded-3xl border border-slate-800 bg-slate-900/80 p-4 text-slate-300">
              {mapsError}
            </div>
          )}

          {shouldShowCurrentLocationMap && (
            <MapView
              routes={[]}
              theme={theme}
              showUserLocation
            />
          )}

          {!data && !shouldShowCurrentLocationMap && (
            <section className="map-panel map-empty-panel overflow-hidden rounded-3xl border border-slate-800 bg-slate-900/80 shadow-glow">
              <div className="flex items-start justify-between gap-4 px-5 py-4">
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Live map</p>
                  <h2 className="mt-1 text-xl font-semibold text-white">Route map</h2>
                  <p className="mt-1 text-sm text-slate-400">Select an origin and destination first. The map will appear after route data is ready.</p>
                </div>
              </div>
              <div className="map-panel-canvas flex items-center justify-center border-t border-slate-800 bg-slate-950 text-center text-sm text-slate-400">
                <div className="map-empty-content px-6">
                  Enter your route details and update the forecast to view the route map.
                </div>
              </div>
            </section>
          )}

          {error && (
            <div className="rounded-3xl border border-rose-400/20 bg-rose-500/10 p-5 text-rose-200">{error}</div>
          )}

          {data && selectedRoute && (
            <>
              <section className="results-layout dashboard-map-grid grid gap-5 xl:grid-cols-[1.6fr_0.62fr]">
                <MapView
                  routes={data.recommendedRoutes}
                  selectedRouteId={selectedRoute?.id}
                  onRouteSelect={setSelectedRouteId}
                  theme={theme}
                  commuteData={data}
                  originLabel={origin}
                  destinationLabel={destination}
                />
                <aside className="app-card route-summary-panel rounded-3xl border border-slate-800 bg-slate-900/80 p-5 shadow-glow">
                  <div className="route-summary-live-stack">
                    <div className="commute-live-card safety-message safety-message-live route-summary-live-card rounded-2xl border border-slate-800 bg-slate-950/70 p-4">
                      <div className="live-card-heading">
                        <div className="safety-message-heading">
                          <span className="section-icon section-icon--route">
                            <RouteNodeIcon />
                          </span>
                          <p className="text-sm text-slate-400">Live commute AI</p>
                        </div>
                        <span className="dashboard-live-pill">{isAutoRefreshing ? 'Refreshing' : 'Live'}</span>
                      </div>
                      <p className="safety-message-copy mt-3 text-sm leading-6 text-slate-200">
                        {data.live?.headline || 'Live commute signals will appear after your first forecast.'}
                      </p>
                      {liveUpdatedLabel && (
                        <p className="mt-3 text-xs text-slate-500">Last updated {liveUpdatedLabel}</p>
                      )}
                    </div>

                    <div className="safety-message safety-message-alert route-summary-live-card rounded-2xl border border-slate-800 bg-slate-950/70 p-4">
                      <div className="safety-message-heading">
                        <span className="section-icon section-icon--alert">
                          <AlertTriangleIcon />
                        </span>
                        <p className="text-sm text-slate-400">Proactive alert</p>
                      </div>
                      <p className="safety-message-copy mt-2 text-sm leading-6 text-slate-200">{primaryAlert}</p>
                    </div>

                    <div className="safety-message safety-message-weather route-summary-live-card rounded-2xl border border-slate-800 bg-slate-950/70 p-4">
                      <div className="safety-message-heading">
                        <span className="section-icon section-icon--weather">
                          <WeatherMiniIcon type={data.weatherForecast?.combined?.condition} className="h-5 w-5" />
                        </span>
                        <p className="text-sm text-slate-400">Weather impact</p>
                      </div>
                      <p className="safety-message-copy mt-2 text-sm leading-6 text-slate-200">{describeWeatherImpact(data.weatherForecast?.combined)}</p>
                    </div>
                  </div>

                  <div className={`route-recommendation-box route-recommendation-box-${selectedAdviceTone} rounded-2xl border border-slate-800 bg-slate-950/70 p-4`}>
                    <div>
                      <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Recommended now</p>
                      <h2 className="mt-2 text-xl font-semibold text-white">{selectedRoute.name}</h2>
                      <p className={`route-summary-advice route-summary-advice-${selectedAdviceTone} mt-2 text-sm text-slate-400`}>
                        <span className={`route-advice-icon route-advice-icon-${selectedAdviceTone}`} aria-hidden="true">
                          {selectedAdviceTone === 'low' ? <InfoCircleIcon className="h-4 w-4" /> : <AlertTriangleIcon className="h-4 w-4" />}
                        </span>
                        <span>{selectedRoute.advice}</span>
                      </p>
                    </div>
                  </div>
                </aside>
              </section>

              <section className="dashboard-lower-grid grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
                <div className="app-card route-list-panel rounded-3xl border border-slate-800 bg-slate-900/80 p-5 shadow-glow">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Routes</p>
                      <h2 className="mt-1 text-xl font-semibold text-white">Alternatives</h2>
                    </div>
                    <span className="text-sm text-slate-400">{data.recommendedRoutes.length} options</span>
                  </div>
                  <div className="mt-4 space-y-3">
                    {data.recommendedRoutes.map(route => {
                      const isSelected = route.id === selectedRoute.id;
                      return (
                        <div key={route.id} className={`route-option-card route-option-risk-${getRiskTone(route.delayRisk)} ${isSelected ? 'route-option-selected border-blue-400 bg-blue-500/10' : 'border-slate-800 bg-slate-950/80'} rounded-2xl border p-4 transition`}>
                          <div className="route-option-content">
                            <div className="route-option-header">
                              <div className="route-option-main">
                                <div className="route-option-title-row">
                                  <p className="route-option-name font-semibold text-white">{route.name}</p>
                                  {isSelected && (
                                    <span className="route-option-selected-pill rounded-full bg-blue-500/15 px-2 py-1 text-xs font-semibold text-blue-200">Selected</span>
                                  )}
                                </div>
                                <p className="route-option-description mt-1 text-sm text-slate-400">{route.choiceLabel} - {route.type} - {route.distanceKm.toFixed(1)} km</p>
                                <p className="route-option-window mt-1 text-xs uppercase tracking-[0.16em] text-slate-500">{formatTrafficWindow(route)}</p>
                              </div>
                              <div className="route-option-risk-corner">
                                {getLabeledRiskBadge('Traffic risk', route.congestionLevel)}
                              </div>
                            </div>
                            <div className="route-option-pills">
                              <RouteEtaPill minutes={route.etaMinutes} />
                              <RouteDelayRiskPill risk={route.delayRisk} />
                              {(route.incidents || []).map((incident, index) => (
                                <RouteRiskReasonPill key={`${route.id}-${incident.type}-${index}`} incident={incident} route={route} />
                              ))}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => setSelectedRouteId(route.id)}
                            className={`route-select-button ${isSelected ? 'route-select-button-selected' : 'route-select-button-idle'} mt-3 inline-flex w-full items-center justify-center rounded-xl px-4 py-2 text-sm font-semibold transition`}
                          >
                            {isSelected ? 'Selected route' : 'Choose this route'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="dashboard-side-stack grid gap-5">
                  {leaveTimeSuggestions.length > 0 && (
                    <section className="app-card leave-time-panel rounded-3xl border border-slate-800 bg-slate-900/80 p-5 shadow-glow">
                      <div className="leave-time-heading">
                        <span className="section-icon section-icon--route">
                          <ClockIcon className="h-5 w-5" />
                        </span>
                        <div>
                          <p className="text-sm text-slate-400">Leave time suggestions</p>
                          <p className="mt-1 text-xs uppercase tracking-[0.18em] text-slate-500">{formatTrafficWindow(selectedRoute)}</p>
                        </div>
                      </div>
                      <div className="leave-time-grid mt-4">
                        {leaveTimeSuggestions.map(suggestion => (
                          <div
                            key={`${selectedRoute.id}-${suggestion.offsetMinutes}`}
                            className={`leave-time-card leave-time-card-${suggestion.tone} ${suggestion.isRecommended ? 'leave-time-card-recommended' : ''} rounded-2xl border border-slate-800 bg-slate-950/70 p-3`}
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div>
                                <p className="leave-time-value text-lg font-semibold text-white">{formatSuggestionTime(suggestion.leaveAt)}</p>
                                <p className="mt-1 text-xs uppercase tracking-[0.16em] text-slate-500">
                                  {suggestion.offsetMinutes === 0 ? 'Selected time' : `${Math.abs(suggestion.offsetMinutes)} min ${suggestion.offsetMinutes < 0 ? 'early' : 'later'}`}
                                </p>
                              </div>
                              {suggestion.isRecommended && (
                                <span className="risk-badge risk-badge-low inline-flex items-center rounded-full px-2 py-1 text-xs font-semibold">
                                  <ShieldCheckIcon className="h-3.5 w-3.5" />
                                  Best
                                </span>
                              )}
                            </div>
                            <div className="leave-time-meta mt-3">
                              <span>ETA {suggestion.etaMinutes} min</span>
                              <span>Arrive {formatSuggestionTime(suggestion.arriveAt)}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </section>
                  )}

                  <section className="app-card insights-panel rounded-3xl border border-slate-800 bg-slate-900/80 p-6 shadow-glow">
                    <p className="text-sm uppercase tracking-[0.24em] text-slate-500">Alerts & insights</p>
                    <div className="insights-list mt-5 space-y-3">
                      {insightCards.map((insight, idx) => {
                        const insightTone = getInsightTone(insight.label);
                        return (
                          <div key={`${insight.label}-${idx}`} className={`insight-card insight-card-${insightTone} rounded-3xl border border-slate-800 bg-slate-950/80 p-4`}>
                            <div className="insight-card-heading">
                              <span className={`section-icon section-icon--${insightTone}`}>
                                <InsightIcon label={insight.label} />
                              </span>
                              <p className="insight-card-title text-xs uppercase tracking-[0.18em] text-slate-500">{insight.label}</p>
                            </div>
                            <p className="insight-card-copy mt-2 text-sm leading-6 text-slate-200">{insight.text}</p>
                          </div>
                        );
                      })}
                    </div>
                  </section>

                  <section className="app-card weather-panel rounded-3xl border border-slate-800 bg-slate-900/80 p-6 shadow-glow">
                    <div className="weather-panel-header">
                      <div className="weather-panel-heading">
                        <p className="weather-panel-eyebrow">Weather</p>
                        <h2 className="weather-panel-title">Commute window</h2>
                      </div>
                      {data.weatherForecast?.sameLocation && (
                        <span className="weather-panel-badge">Same place</span>
                      )}
                    </div>
                    <div className="weather-panel-body">
                      <WeatherAtmosphere weather={data.weatherForecast.combined} source={data.weatherForecast.source} />

                      {(weatherLocations.length > 0 || forecastRows.length > 0) && (
                        <div className="weather-window-bottom">
                          {weatherLocations.length > 0 && (
                            <section className="weather-window-section weather-window-current">
                              <div className="weather-window-heading">
                                <p>Current</p>
                                <span className="weather-route-chip" aria-label={`${routeOriginLabel} to ${routeDestinationLabel}`}>
                                  <span className="weather-route-point">{routeOriginLabel}</span>
                                  <ToArrowIcon className="weather-route-arrow h-3 w-3" />
                                  <span className="weather-route-point">{routeDestinationLabel}</span>
                                </span>
                              </div>
                              <div className="weather-window-stack weather-current-grid">
                                {weatherLocations.map(location => (
                                  <WeatherCurrentCard key={`${location.role}-${location.label}`} location={location} />
                                ))}
                              </div>
                            </section>
                          )}

                          {forecastRows.length > 0 && (
                            <section className="weather-window-section weather-window-future">
                              <div className="weather-window-heading">
                                <p>Future</p>
                                <span>{futureWeatherSourceLabel || 'Selected place'}</span>
                              </div>
                              <div className="weather-window-stack weather-forecast-grid">
                                {forecastRows.slice(0, 4).map((forecast, index) => (
                                  <WeatherForecastRow key={`${forecast.time}-${index}`} forecast={forecast} />
                                ))}
                              </div>
                            </section>
                          )}
                        </div>
                      )}
                    </div>
                  </section>
                </div>
              </section>

            </>
          )}
        </main>
      </div>
      <ChatBox commuteData={data} />
    </div>
  );
}

export default App;
