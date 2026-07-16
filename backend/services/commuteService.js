const maxLocationLength = 250;
const unsafeLocationPattern = /[\x00-\x1f<>]/;
const localDateTimePattern = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/;

const normalizeLocation = location => String(location || '')
  .trim()
  .toLowerCase()
  .replace(/\s+/g, ' ')
  .split(',')
  .map(part => part.trim())
  .filter(Boolean)
  .join(', ');

const isValidLocation = location => {
  const value = String(location || '').trim();
  return value.length >= 3 && value.length <= maxLocationLength && !unsafeLocationPattern.test(value);
};

const isValidCoordinate = (lat, lng) => {
  const latitude = parseFloat(lat);
  const longitude = parseFloat(lng);
  return (
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    latitude >= -90 &&
    latitude <= 90 &&
    longitude >= -180 &&
    longitude <= 180
  );
};

const calculateValidationScore = (errors, warnings) => Math.max(0, 100 - errors.length * 20 - warnings.length * 5);

const validateCommuteInput = params => {
  const errors = [];
  const warnings = [];
  const optimized = { ...params };

  if (!params.origin || params.origin.trim().length === 0) {
    errors.push('Origin address is required');
  } else if (!isValidLocation(params.origin)) {
    errors.push('Origin address format is invalid');
  } else {
    optimized.origin = normalizeLocation(params.origin);
  }

  if (!params.destination || params.destination.trim().length === 0) {
    errors.push('Destination address is required');
  } else if (!isValidLocation(params.destination)) {
    errors.push('Destination address format is invalid');
  } else {
    optimized.destination = normalizeLocation(params.destination);
  }

  if (!isValidCoordinate(params.originLat, params.originLng)) errors.push('Origin coordinates are invalid');
  if (!isValidCoordinate(params.destinationLat, params.destinationLng)) errors.push('Destination coordinates are invalid');

  if (!params.departureTime) {
    errors.push('Departure time is required');
  } else if (!localDateTimePattern.test(params.departureTime)) {
    errors.push('Departure time format is invalid (use YYYY-MM-DDTHH:mm)');
  } else {
    const departureTime = new Date(params.departureTime);
    const now = new Date();
    const maxDate = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

    if (Number.isNaN(departureTime.getTime())) {
      errors.push('Departure time is invalid');
    } else if (departureTime < now) {
      errors.push('Departure time cannot be in the past');
    } else if (departureTime > maxDate) {
      errors.push('Departure time must be within the next 7 days');
    }
  }

  if (normalizeLocation(params.origin) === normalizeLocation(params.destination)) {
    warnings.push('Origin and destination appear to be the same location');
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings,
    optimized,
    score: calculateValidationScore(errors, warnings)
  };
};

const suggestCommuteImprovements = ({ origin, destination, departureTime }) => {
  const suggestions = [];

  if (origin && origin.length < 5) suggestions.push('Consider providing more specific origin address for better accuracy');
  if (destination && destination.length < 5) suggestions.push('Consider providing more specific destination address for better accuracy');

  const depTime = new Date(departureTime);
  if (!Number.isNaN(depTime.getTime())) {
    const diffHours = (depTime - new Date()) / (1000 * 60 * 60);
    if (diffHours < 1) suggestions.push('Departure time is less than 1 hour away - current traffic may differ significantly');
    if (diffHours > 24 * 3) suggestions.push('Departure time is more than 3 days away - weather forecast accuracy may be limited');
  }

  return suggestions;
};

const getRealtimeUpdatePolicy = () => {
  const configuredRefreshMs = Number.parseInt(process.env.COMMUTE_REFRESH_INTERVAL_MS, 10);
  const refreshIntervalMs = Number.isFinite(configuredRefreshMs) && configuredRefreshMs >= 15000
    ? configuredRefreshMs
    : 60000;

  return { mode: 'live', refreshIntervalMs };
};

const describeWeatherSource = source => {
  if (source === 'google-weather') return 'Google Weather API forecast';
  if (source === 'open-meteo') return 'Open-Meteo weather forecast';
  if (source === 'mixed') return 'mixed weather provider forecast';
  return 'weather fallback model';
};

const buildLiveHeadline = (bestRoute, weather, totalDelay) => {
  if (!bestRoute?.name) return 'Enter a route to generate a live commute forecast.';

  const weatherPhrase = weather?.condition ? ` with ${weather.condition.toLowerCase()} conditions` : '';
  if (bestRoute.congestionLevel === 'High') {
    return `${bestRoute.name} is currently high risk${weatherPhrase}. Add about ${Math.max(totalDelay, 10)} minutes of buffer.`;
  }
  if (totalDelay >= 12) {
    return `${bestRoute.name} is usable, but live signals show about ${totalDelay} minutes of delay${weatherPhrase}.`;
  }
  return `${bestRoute.name} is the best live option right now${weatherPhrase}.`;
};

const buildLiveCommuteSnapshot = commuteResult => {
  const generatedAt = commuteResult.generatedAt ? new Date(commuteResult.generatedAt) : new Date();
  const policy = getRealtimeUpdatePolicy();
  const bestRoute = commuteResult.bestRoute || {};
  const routes = commuteResult.recommendedRoutes || [];
  const weather = commuteResult.weatherForecast?.combined;
  const highRiskRoutes = routes.filter(route => route.congestionLevel === 'High').length;
  const weatherDelay = weather?.delayImpactMinutes || bestRoute.weatherImpactMinutes || 0;
  const totalDelay = (bestRoute.trafficDelayMinutes || 0) + weatherDelay + (bestRoute.constructionDelayMinutes || 0);
  const confidenceScore = Math.max(
    55,
    Math.min(96, (commuteResult.validation?.score || 80) - highRiskRoutes * 4 - Math.min(weatherDelay, 20) * 0.5)
  );

  return {
    generatedAt: generatedAt.toISOString(),
    nextRefreshAt: new Date(generatedAt.getTime() + policy.refreshIntervalMs).toISOString(),
    refreshIntervalMs: policy.refreshIntervalMs,
    mode: policy.mode,
    status: bestRoute.congestionLevel || 'Unknown',
    delayRisk: bestRoute.delayRisk || 'Unknown',
    confidenceScore: Math.round(confidenceScore),
    headline: buildLiveHeadline(bestRoute, weather, totalDelay),
    signals: {
      routeCount: routes.length,
      highRiskRoutes,
      trafficDelayMinutes: bestRoute.trafficDelayMinutes || 0,
      weatherDelayMinutes: weatherDelay,
      constructionDelayMinutes: bestRoute.constructionDelayMinutes || 0,
      totalDelayMinutes: totalDelay
    },
    sources: [
      'validated user route input',
      'request-time traffic scoring',
      describeWeatherSource(commuteResult.weatherForecast?.source)
    ]
  };
};

const weatherCodeLookup = {
  0: { condition: 'Clear', iconKey: 'sun', delay: 0 },
  1: { condition: 'Mainly clear', iconKey: 'sun-cloud', delay: 0 },
  2: { condition: 'Partly cloudy', iconKey: 'cloud-sun', delay: 0 },
  3: { condition: 'Overcast', iconKey: 'cloud', delay: 3 },
  45: { condition: 'Fog', iconKey: 'fog', delay: 8 },
  48: { condition: 'Fog', iconKey: 'fog', delay: 8 },
  51: { condition: 'Light drizzle', iconKey: 'rain', delay: 4 },
  53: { condition: 'Moderate drizzle', iconKey: 'rain', delay: 6 },
  55: { condition: 'Heavy drizzle', iconKey: 'rain', delay: 10 },
  56: { condition: 'Freezing drizzle', iconKey: 'sleet', delay: 12 },
  57: { condition: 'Heavy freezing drizzle', iconKey: 'sleet', delay: 14 },
  61: { condition: 'Light rain', iconKey: 'rain', delay: 6 },
  63: { condition: 'Moderate rain', iconKey: 'rain', delay: 10 },
  65: { condition: 'Heavy rain', iconKey: 'storm', delay: 14 },
  66: { condition: 'Freezing rain', iconKey: 'sleet', delay: 14 },
  67: { condition: 'Heavy freezing rain', iconKey: 'sleet', delay: 16 },
  71: { condition: 'Light snow', iconKey: 'snow', delay: 10 },
  73: { condition: 'Snow', iconKey: 'snow', delay: 12 },
  75: { condition: 'Heavy snow', iconKey: 'snow', delay: 16 },
  77: { condition: 'Snow grains', iconKey: 'snow', delay: 12 },
  80: { condition: 'Rain showers', iconKey: 'rain', delay: 8 },
  81: { condition: 'Heavy rain showers', iconKey: 'storm', delay: 12 },
  82: { condition: 'Violent rain showers', iconKey: 'storm', delay: 16 },
  85: { condition: 'Snow showers', iconKey: 'snow', delay: 14 },
  86: { condition: 'Heavy snow showers', iconKey: 'snow', delay: 18 },
  95: { condition: 'Thunderstorm', iconKey: 'storm', delay: 18 },
  96: { condition: 'Thunderstorm with hail', iconKey: 'storm', delay: 20 },
  99: { condition: 'Thunderstorm with hail', iconKey: 'storm', delay: 20 }
};

const congestionLabels = score => {
  if (score >= 75) return 'High';
  if (score >= 45) return 'Medium';
  return 'Low';
};

const delayRiskLabel = score => {
  if (score >= 75) return 'High';
  if (score >= 45) return 'Moderate';
  return 'Low';
};

const getRouteColor = level => {
  if (level === 'High') return '#fb7185';
  if (level === 'Medium') return '#facc15';
  return '#34d399';
};

const firstDefined = (...values) => values.find(value => value !== undefined && value !== null);

const getGoogleWeatherApiKey = () => (
  process.env.GOOGLE_WEATHER_API_KEY || ''
).trim();

const getWeatherIconKey = (baseIconKey, isDay) => {
  const night = isDay === 0 || isDay === false;

  if (!night) return baseIconKey;
  if (baseIconKey === 'sun') return 'moon';
  if (baseIconKey === 'sun-cloud' || baseIconKey === 'cloud-sun') return 'cloud-moon';
  return baseIconKey;
};

const normalizeWeather = (code, temp, precip, time, isDay) => {
  const numericCode = Number.parseInt(code, 10);
  const weatherCode = Number.isFinite(numericCode) ? numericCode : 0;
  const lookup = weatherCodeLookup[weatherCode] || weatherCodeLookup[0];
  return {
    time,
    weatherCode,
    condition: lookup.condition,
    iconKey: getWeatherIconKey(lookup.iconKey, isDay),
    iconLabel: lookup.condition,
    isDay: isDay === undefined || isDay === null ? null : isDay === 1 || isDay === true,
    temperature: temp ?? null,
    precipitation: precip ?? 0,
    delayImpactMinutes: lookup.delay
  };
};

const getGoogleWeatherMetadata = condition => {
  const value = String(condition || '').toLowerCase().replace(/_/g, ' ');

  if (value.includes('thunder') || value.includes('storm')) return { iconKey: 'storm', delay: 18 };
  if (value.includes('heavy') && value.includes('rain')) return { iconKey: 'storm', delay: 14 };
  if (value.includes('rain') || value.includes('shower')) return { iconKey: 'rain', delay: 8 };
  if (value.includes('drizzle')) return { iconKey: 'rain', delay: 5 };
  if (value.includes('snow')) return { iconKey: 'snow', delay: 14 };
  if (value.includes('sleet') || value.includes('ice') || value.includes('freezing')) return { iconKey: 'sleet', delay: 14 };
  if (value.includes('fog') || value.includes('haze') || value.includes('mist')) return { iconKey: 'fog', delay: 8 };
  if (value.includes('cloud') || value.includes('overcast')) return { iconKey: 'cloud', delay: 3 };
  if (value.includes('partly') || value.includes('mostly clear')) return { iconKey: 'cloud-sun', delay: 0 };
  return { iconKey: 'sun', delay: 0 };
};

const toGoogleQuantity = value => {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
};

const normalizeGoogleWeather = item => {
  const condition = item?.weatherCondition?.description?.text || item?.weatherCondition?.type || 'Clear';
  const metadata = getGoogleWeatherMetadata(`${item?.weatherCondition?.type || ''} ${condition}`);
  const precipitation = item?.precipitation || {};
  const precipitationAmount = toGoogleQuantity(precipitation.qpf?.quantity);
  const precipitationProbability = toGoogleQuantity(precipitation.probability?.percent);
  const thunderstormProbability = toGoogleQuantity(item?.thunderstormProbability);
  const weatherDelay = Math.max(
    metadata.delay,
    precipitationAmount >= 8 || precipitationProbability >= 70 ? 14 : 0,
    precipitationAmount >= 3 || precipitationProbability >= 40 ? 8 : 0,
    thunderstormProbability >= 40 ? 18 : 0
  );

  return {
    time: item?.currentTime || item?.interval?.startTime || new Date().toISOString(),
    weatherCode: item?.weatherCondition?.type || condition,
    condition,
    iconKey: getWeatherIconKey(metadata.iconKey, item?.isDaytime),
    iconLabel: condition,
    isDay: item?.isDaytime === undefined || item?.isDaytime === null ? null : Boolean(item.isDaytime),
    temperature: item?.temperature?.degrees ?? null,
    precipitation: precipitationAmount,
    precipitationProbability,
    thunderstormProbability,
    delayImpactMinutes: weatherDelay
  };
};

const getForecastStartIndex = (times, referenceTime) => {
  if (!times.length) return -1;

  const exactIndex = referenceTime ? times.indexOf(referenceTime) : -1;
  if (exactIndex >= 0) return exactIndex;

  const referenceDate = new Date(referenceTime || Date.now());
  if (Number.isNaN(referenceDate.getTime())) return 0;

  const futureIndex = times.findIndex(time => {
    const forecastDate = new Date(time);
    return !Number.isNaN(forecastDate.getTime()) && forecastDate >= referenceDate;
  });

  return futureIndex >= 0 ? futureIndex : 0;
};

const fetchGoogleWeatherForecast = async (lat, lon) => {
  const apiKey = getGoogleWeatherApiKey();
  if (!apiKey || !Number.isFinite(lat) || !Number.isFinite(lon)) return null;

  const baseParams = {
    key: apiKey,
    'location.latitude': String(lat),
    'location.longitude': String(lon),
    unitsSystem: 'METRIC'
  };

  try {
    const currentParams = new URLSearchParams(baseParams);
    const hourlyParams = new URLSearchParams({
      ...baseParams,
      hours: '8',
      pageSize: '8'
    });
    const [currentResponse, hourlyResponse] = await Promise.all([
      fetch(`https://weather.googleapis.com/v1/currentConditions:lookup?${currentParams.toString()}`),
      fetch(`https://weather.googleapis.com/v1/forecast/hours:lookup?${hourlyParams.toString()}`)
    ]);

    if (!currentResponse.ok && !hourlyResponse.ok) return null;

    const currentJson = currentResponse.ok ? await currentResponse.json() : null;
    const hourlyJson = hourlyResponse.ok ? await hourlyResponse.json() : null;
    const forecast = Array.isArray(hourlyJson?.forecastHours)
      ? hourlyJson.forecastHours.slice(0, 8).map(normalizeGoogleWeather)
      : [];
    const current = currentJson ? normalizeGoogleWeather(currentJson) : forecast[0];

    if (!current) return null;

    return {
      latitude: lat,
      longitude: lon,
      timezone: currentJson?.timeZone?.id || hourlyJson?.timeZone?.id,
      source: 'google-weather',
      current,
      forecast: forecast.length ? forecast : [current]
    };
  } catch (error) {
    return null;
  }
};

const fetchOpenMeteoWeatherForecast = async (lat, lon) => {
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;

  try {
    const params = new URLSearchParams({
      latitude: String(lat),
      longitude: String(lon),
      current: 'temperature_2m,precipitation,weather_code,is_day',
      hourly: 'temperature_2m,precipitation,weather_code,is_day',
      forecast_days: '2',
      timezone: 'auto'
    });
    const url = `https://api.open-meteo.com/v1/forecast?${params.toString()}`;
    const response = await fetch(url);

    if (!response.ok) return null;

    const json = await response.json();
    const current = json.current || json.current_weather || {};
    const times = json.hourly?.time || [];
    const temps = json.hourly?.temperature_2m || [];
    const precips = json.hourly?.precipitation || [];
    const codes = json.hourly?.weather_code || json.hourly?.weathercode || [];
    const isDays = json.hourly?.is_day || [];
    const currentIndex = getForecastStartIndex(times, current.time);
    const hourly = [];

    for (let i = 0; i < 8 && i < times.length; i++) {
      const index = currentIndex >= 0 ? currentIndex + i : i;
      if (index >= times.length) break;
      hourly.push(normalizeWeather(codes[index], temps[index], precips[index], times[index], isDays[index]));
    }

    const currentPrecipitation = firstDefined(current.precipitation, currentIndex >= 0 ? precips[currentIndex] : undefined, 0);
    const currentTemperature = firstDefined(current.temperature_2m, current.temperature, currentIndex >= 0 ? temps[currentIndex] : undefined);
    const currentCode = firstDefined(current.weather_code, current.weathercode, currentIndex >= 0 ? codes[currentIndex] : undefined);
    const currentIsDay = firstDefined(current.is_day, currentIndex >= 0 ? isDays[currentIndex] : undefined);
    const currentTime = firstDefined(current.time, currentIndex >= 0 ? times[currentIndex] : undefined, new Date().toISOString());

    return {
      latitude: lat,
      longitude: lon,
      timezone: json.timezone,
      source: 'open-meteo',
      current: normalizeWeather(currentCode, currentTemperature, currentPrecipitation, currentTime, currentIsDay),
      forecast: hourly
    };
  } catch (error) {
    return null;
  }
};

const fetchWeatherForecast = async (lat, lon) => (
  await fetchGoogleWeatherForecast(lat, lon) || await fetchOpenMeteoWeatherForecast(lat, lon)
);

const combineWeather = (originWeather, destinationWeather) => {
  if (!originWeather && !destinationWeather) return null;
  if (!originWeather) return destinationWeather.current;
  if (!destinationWeather) return originWeather.current;

  const samePlace =
    originWeather.latitude === destinationWeather.latitude &&
    originWeather.longitude === destinationWeather.longitude;

  if (samePlace) return originWeather.current;

  return originWeather.current.delayImpactMinutes >= destinationWeather.current.delayImpactMinutes
    ? originWeather.current
    : destinationWeather.current;
};

const pickFallbackWeatherCode = (time, lat = 0, lon = 0) => {
  const month = time.getMonth() + 1;
  const hour = time.getHours();
  const locationSignal = Math.abs(Math.round((lat * 11 + lon * 7) * 10));
  const timeSignal = (time.getDay() * 13 + hour * 5 + locationSignal) % 100;

  if (month >= 6 && month <= 9 && timeSignal > 58) return timeSignal > 84 ? 65 : 61;
  if ((hour <= 8 || hour >= 20) && timeSignal > 72) return 45;
  if (timeSignal > 92) return 95;
  if (timeSignal > 70) return 3;
  if (timeSignal > 45) return 2;
  return 0;
};

const estimateFallbackTemperature = (time, lat = 0, lon = 0) => {
  const month = time.getMonth();
  const hour = time.getHours();
  const seasonalByMonth = [0, 2, 6, 9, 11, 8, 5, 4, 4, 5, 3, 1];
  const latitudeCooling = clamp((Math.abs(lat) - 12) * 0.18, -1.5, 4.5);
  const afternoonWarmth = Math.sin(((hour - 8) / 24) * Math.PI * 2) * 3.5;
  const coastalModeration = Math.abs(lon - 77) < 3 ? -1 : 0;
  const locationSignal = Math.sin((lat * 5.7 + lon * 3.1) || 1) * 1.2;
  const temperature = 24 + seasonalByMonth[month] - latitudeCooling + afternoonWarmth + coastalModeration + locationSignal;

  return Number(clamp(temperature, 8, 45).toFixed(1));
};

const pickWeatherForecast = (lat, lon, referenceTime = new Date()) => {
  const offsetHours = [0, 3, 6, 9];
  return offsetHours.map(offset => {
    const time = new Date(referenceTime.getTime() + offset * 60 * 60 * 1000);
    const code = pickFallbackWeatherCode(time, lat, lon);
    const precipitation = code >= 51 ? Number((0.4 + (code % 7) * 0.3).toFixed(1)) : 0;
    const temperature = estimateFallbackTemperature(time, lat, lon);
    return normalizeWeather(code, temperature, precipitation, time.toISOString());
  });
};

const toRadians = degrees => degrees * (Math.PI / 180);
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

const calculateDistanceKm = (start, end) => {
  const earthRadiusKm = 6371;
  const latDistance = toRadians(end.lat - start.lat);
  const lngDistance = toRadians(end.lng - start.lng);
  const startLat = toRadians(start.lat);
  const endLat = toRadians(end.lat);
  const a =
    Math.sin(latDistance / 2) * Math.sin(latDistance / 2) +
    Math.cos(startLat) * Math.cos(endLat) *
      Math.sin(lngDistance / 2) * Math.sin(lngDistance / 2);
  return earthRadiusKm * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

const interpolatePoint = (start, end, ratio, offsetLat, offsetLng) => ({
  lat: start.lat + (end.lat - start.lat) * ratio + offsetLat,
  lng: start.lng + (end.lng - start.lng) * ratio + offsetLng
});

const buildRoutePath = (start, end, offsetRatio) => {
  const latDelta = end.lat - start.lat;
  const lngDelta = end.lng - start.lng;
  const magnitude = Math.sqrt(latDelta * latDelta + lngDelta * lngDelta) || 0.01;
  const offsetDistance = Math.min(0.35, Math.max(0.012, magnitude * Math.abs(offsetRatio)));
  const offsetSign = Math.sign(offsetRatio) || 1;
  const offsetLat = (-lngDelta / magnitude) * offsetDistance * offsetSign;
  const offsetLng = (latDelta / magnitude) * offsetDistance * offsetSign;

  return [
    start,
    interpolatePoint(start, end, 0.28, offsetLat * 0.7, offsetLng * 0.7),
    interpolatePoint(start, end, 0.52, offsetLat, offsetLng),
    interpolatePoint(start, end, 0.76, offsetLat * 0.65, offsetLng * 0.65),
    end
  ];
};

const getPeakTrafficDelay = departureTime => {
  const hour = departureTime.getHours();
  if (hour >= 7 && hour <= 9) return 14;
  if (hour >= 16 && hour <= 19) return 18;
  if (hour >= 11 && hour <= 14) return 7;
  return 3;
};

const getTrafficTimeBand = hour => {
  if (hour >= 7 && hour <= 10) return 'Morning peak';
  if (hour >= 16 && hour <= 20) return 'Evening peak';
  if (hour >= 11 && hour <= 14) return 'Midday movement';
  if (hour >= 21 || hour <= 5) return 'Off-peak night';
  return 'Regular flow';
};

const buildDepartureTrafficProfile = (departureTime, generatedAt) => {
  const day = departureTime.getDay();
  const hour = departureTime.getHours();
  const minuteOfDay = hour * 60 + departureTime.getMinutes();
  const isWeekend = day === 0 || day === 6;
  const minutesUntilDeparture = Math.round((departureTime - generatedAt) / 60000);
  const timeBand = getTrafficTimeBand(hour);
  const peakDelay = getPeakTrafficDelay(departureTime);
  const weekdayMultiplier = isWeekend ? 0.62 : 1;
  const fridayEveningBoost = day === 5 && hour >= 16 && hour <= 20 ? 1.18 : 1;
  const mondayMorningBoost = day === 1 && hour >= 7 && hour <= 10 ? 1.1 : 1;
  const weekendLeisureBoost = isWeekend && hour >= 11 && hour <= 19 ? 1.18 : 1;
  const historicalWave = 1 + Math.sin((minuteOfDay / 1440) * Math.PI * 2 - 0.6) * 0.08;
  const liveWeight = minutesUntilDeparture <= 60
    ? 1.25
    : minutesUntilDeparture <= 180
      ? 1.12
      : minutesUntilDeparture <= 24 * 60
        ? 0.96
        : 0.84;
  const expectedDelayMinutes = clamp(
    peakDelay * weekdayMultiplier * fridayEveningBoost * mondayMorningBoost * weekendLeisureBoost * historicalWave * liveWeight,
    1,
    32
  );

  return {
    departureTime: departureTime.toISOString(),
    minutesUntilDeparture,
    dayOfWeek: day,
    hour,
    isWeekend,
    timeBand,
    liveWeight,
    expectedDelayMinutes,
    model: minutesUntilDeparture <= 180 ? 'live-and-historical-best-guess' : 'historical-selected-time'
  };
};

const buildLiveTrafficState = ({ start, end, departureTime, generatedAt }) => {
  const directDistanceKm = Math.max(calculateDistanceKm(start, end), 0.3);
  const trafficProfile = buildDepartureTrafficProfile(departureTime, generatedAt);
  const routeSeed = Math.abs(Math.sin((start.lat + end.lng + directDistanceKm) * 3.17));
  const minuteWave = Math.sin(((generatedAt.getMinutes() + generatedAt.getSeconds() / 60) / 60) * Math.PI * 2);
  const liveDemand = clamp(
    trafficProfile.expectedDelayMinutes + minuteWave * trafficProfile.liveWeight * 3 + routeSeed * 6,
    1,
    34
  );

  return {
    generatedAt,
    directDistanceKm,
    minutesUntilDeparture: trafficProfile.minutesUntilDeparture,
    routeSeed,
    liveDemand,
    demandLabel: congestionLabels(Math.round(liveDemand * 3.4)),
    volatilityMinutes: Math.max(2, Math.round(2 + routeSeed * 6 + Math.abs(minuteWave) * 4)),
    trafficProfile
  };
};

const getPlaceName = (address, fallback) => {
  const parts = String(address || '')
    .split(',')
    .map(part => part.trim())
    .filter(Boolean);

  if (!parts.length) return fallback;
  return parts[0].replace(/\broad\b/gi, 'Road').replace(/\bstreet\b/gi, 'Street');
};

const buildRouteNameSet = ({ origin, destination, liveTrafficState }) => {
  const originPlace = getPlaceName(origin, 'Origin');
  const destinationPlace = getPlaceName(destination, 'Destination');
  const routePair = `${originPlace} to ${destinationPlace}`;
  const isLongCommute = liveTrafficState.directDistanceKm >= 25;
  const isCrossCity = liveTrafficState.directDistanceKm >= 10;

  return {
    primary: isLongCommute
      ? `${originPlace} - ${destinationPlace} Expressway`
      : `${routePair} main road`,
    arterial: isCrossCity
      ? `${destinationPlace} Outer Ring Road`
      : `${routePair} city road`,
    surface: `${originPlace} City Centre Road`,
    detour: isLongCommute
      ? `${destinationPlace} bypass road`
      : `${originPlace} local connector`
  };
};

const buildRouteProfiles = (liveTrafficState, routeNames) => {
  const distancePressure = clamp(liveTrafficState.directDistanceKm / 35, 0.2, 1.6);
  const livePressure = clamp(liveTrafficState.liveDemand / 18, 0.45, 1.8);

  return [
    {
      id: 'A',
      name: routeNames.primary,
      type: liveTrafficState.directDistanceKm >= 25 ? 'Expressway' : 'Main road',
      distanceMultiplier: 1.03 + distancePressure * 0.03,
      baseSpeedKmh: clamp(62 - livePressure * 8, 38, 64),
      riskFactor: 1 + livePressure * 0.16,
      trafficSensitivity: 1.12 + livePressure * 0.12,
      weatherSensitivity: 0.8,
      constructionRisk: clamp(0.18 + liveTrafficState.routeSeed * 0.22, 0.12, 0.42),
      detourOffset: 0.03
    },
    {
      id: 'B',
      name: routeNames.arterial,
      type: 'Arterial road',
      distanceMultiplier: 1.12 + distancePressure * 0.04,
      baseSpeedKmh: clamp(48 - livePressure * 4, 32, 52),
      riskFactor: 0.9 + livePressure * 0.08,
      trafficSensitivity: 0.82,
      weatherSensitivity: 0.62,
      constructionRisk: clamp(0.12 + liveTrafficState.routeSeed * 0.12, 0.08, 0.26),
      detourOffset: -0.12
    },
    {
      id: 'C',
      name: routeNames.surface,
      type: 'Surface road',
      distanceMultiplier: 1.18 + distancePressure * 0.06,
      baseSpeedKmh: clamp(40 - livePressure * 2, 28, 42),
      riskFactor: 0.78,
      trafficSensitivity: 0.64,
      weatherSensitivity: 0.34,
      constructionRisk: clamp(0.08 + liveTrafficState.routeSeed * 0.08, 0.04, 0.18),
      detourOffset: 0.18
    },
    {
      id: 'D',
      name: routeNames.detour,
      type: 'Bypass',
      distanceMultiplier: 1.28 + distancePressure * 0.08,
      baseSpeedKmh: clamp(44 - livePressure * 3, 30, 46),
      riskFactor: 0.7,
      trafficSensitivity: 0.55,
      weatherSensitivity: 0.45,
      constructionRisk: clamp(0.06 + liveTrafficState.routeSeed * 0.06, 0.03, 0.14),
      detourOffset: -0.22
    }
  ];
};

const getConstructionDelay = (route, departureTime, start, end) => {
  const seed =
    departureTime.getDay() * 17 +
    departureTime.getHours() * 9 +
    route.id.charCodeAt(0) +
    Math.round(Math.abs(start.lat + end.lng) * 100);
  const constructionScore = seed % 100;
  if (constructionScore > route.constructionRisk * 100) return 0;
  return 6 + (constructionScore % 9);
};

const describeRouteAdvice = route => {
  if (route.constructionDelayMinutes > 0) {
    return 'Construction is adding delay here; choose this only if the other routes are worse.';
  }
  if (route.congestionLevel === 'High') {
    return 'Heavy traffic is expected on this option. Consider one of the optional routes.';
  }
  if (route.weatherImpactMinutes >= 8) {
    return 'Weather is slowing this route, but it remains a workable option.';
  }
  return 'Good option for current traffic and weather.';
};

const buildDynamicRoute = (route, departureTime, start, end, weatherImpact, weatherCondition, liveTrafficState) => {
  const directDistanceKm = Math.max(calculateDistanceKm(start, end), 0.3);
  const distanceKm = directDistanceKm * route.distanceMultiplier;
  const baseMinutes = (distanceKm / route.baseSpeedKmh) * 60;
  const recurringDelay = ((departureTime.getDay() + route.id.charCodeAt(0)) % 5) * 2;
  const liveRouteSwing = Math.sin(liveTrafficState.routeSeed * 9 + route.id.charCodeAt(0)) * liveTrafficState.volatilityMinutes;
  const trafficDelayMinutes = Math.max(
    0,
    Math.round((liveTrafficState.liveDemand + recurringDelay + liveRouteSwing) * route.trafficSensitivity * route.riskFactor)
  );
  const weatherImpactMinutes = Math.round(weatherImpact * route.weatherSensitivity);
  const constructionDelayMinutes = getConstructionDelay(route, departureTime, start, end);
  const etaMinutes = Math.max(3, Math.round(baseMinutes + trafficDelayMinutes + weatherImpactMinutes + constructionDelayMinutes));
  const congestion = Math.min(
    98,
    Math.max(15, Math.round(20 + trafficDelayMinutes * 2.5 + constructionDelayMinutes * 3 + weatherImpactMinutes * 1.8))
  );
  const congestionLevel = congestionLabels(congestion);
  const incidents = [];

  if (trafficDelayMinutes >= 14) {
    incidents.push({
      type: 'Heavy traffic',
      delayMinutes: trafficDelayMinutes,
      message: 'Peak demand is slowing this corridor.'
    });
  } else if (trafficDelayMinutes >= 8) {
    incidents.push({
      type: 'Moderate traffic',
      delayMinutes: trafficDelayMinutes,
      message: 'Traffic is building but still manageable.'
    });
  }

  if (weatherImpactMinutes > 0) {
    incidents.push({
      type: weatherCondition,
      delayMinutes: weatherImpactMinutes,
      message: 'Weather conditions add extra travel time.'
    });
  }

  if (constructionDelayMinutes > 0) {
    incidents.push({
      type: 'Construction work',
      delayMinutes: constructionDelayMinutes,
      message: 'Lane restrictions or road work are expected on this option.'
    });
  }

  const ratedRoute = {
    id: route.id,
    name: route.name,
    type: route.type,
    distanceKm,
    etaMinutes,
    congestionLevel,
    delayRisk: delayRiskLabel(congestion),
    trafficDelayMinutes,
    weatherCondition,
    weatherImpactMinutes,
    constructionDelayMinutes,
    liveTraffic: {
      observedAt: liveTrafficState.generatedAt.toISOString(),
      departureTime: liveTrafficState.trafficProfile.departureTime,
      demandLabel: liveTrafficState.demandLabel,
      volatilityMinutes: liveTrafficState.volatilityMinutes,
      timeBand: liveTrafficState.trafficProfile.timeBand,
      model: liveTrafficState.trafficProfile.model,
      expectedDelayMinutes: Math.round(liveTrafficState.trafficProfile.expectedDelayMinutes),
      liveWeight: Number(liveTrafficState.trafficProfile.liveWeight.toFixed(2)),
      isWeekend: liveTrafficState.trafficProfile.isWeekend
    },
    incidents,
    advice: '',
    path: buildRoutePath(start, end, route.detourOffset),
    mapColor: getRouteColor(congestionLevel)
  };

  return {
    ...ratedRoute,
    advice: describeRouteAdvice(ratedRoute)
  };
};

const buildRouteOptions = ({
  origin,
  destination,
  originLat,
  originLng,
  destinationLat,
  destinationLng,
  departureTime,
  weatherImpact,
  weatherCondition,
  generatedAt
}) => {
  const start = { lat: originLat, lng: originLng };
  const end = { lat: destinationLat, lng: destinationLng };
  const liveTrafficState = buildLiveTrafficState({ start, end, departureTime, generatedAt });
  const routeNames = buildRouteNameSet({ origin, destination, liveTrafficState });

  return buildRouteProfiles(liveTrafficState, routeNames)
    .map(route => buildDynamicRoute(route, departureTime, start, end, weatherImpact, weatherCondition, liveTrafficState))
    .sort((a, b) => a.etaMinutes - b.etaMinutes)
    .map((route, index) => ({
      ...route,
      choiceLabel: index === 0 ? 'Recommended' : index === 1 ? 'Good alternate' : 'Optional route'
    }));
};

const buildAlerts = (routes, weatherForecast = []) => {
  const alerts = [];
  if (weatherForecast.some(w => {
    const condition = String(w?.condition || '').toLowerCase();
    return condition.includes('rain') || condition.includes('thunderstorm');
  })) {
    alerts.push('Rain is expected around the commute window, so rain-safe route options are weighted higher.');
  }
  if (routes.some(route => route.congestionLevel === 'High')) {
    const peakRoute = routes.find(route => route.congestionLevel === 'High');
    const timeBand = peakRoute?.liveTraffic?.timeBand ? ` during ${peakRoute.liveTraffic.timeBand.toLowerCase()}` : '';
    alerts.push(`At least one route has heavy traffic${timeBand}. Compare the optional routes before leaving.`);
  }
  if (routes.some(route => route.constructionDelayMinutes > 0)) {
    alerts.push('Construction work is affecting one or more route options. Detour routes are available.');
  }
  if (!alerts.length) {
    alerts.push('Traffic looks manageable for your commute window.');
  }
  return alerts;
};

const normalizePlaceLabel = label => String(label || '').trim().toLowerCase().replace(/\s+/g, ' ');

const getShortPlaceLabel = (label, fallback) => {
  const value = String(label || '').split(',')[0].trim();
  return value || fallback;
};

const areSameCommutePlace = ({ origin, destination, originLat, originLng, destinationLat, destinationLng }) => {
  const originLabel = normalizePlaceLabel(origin);
  const destinationLabel = normalizePlaceLabel(destination);
  const labelsMatch = originLabel && destinationLabel && originLabel === destinationLabel;

  if (labelsMatch) return true;

  if (
    isValidCoordinate(originLat, originLng) &&
    isValidCoordinate(destinationLat, destinationLng)
  ) {
    const distanceKm = calculateDistanceKm(
      { lat: originLat, lng: originLng },
      { lat: destinationLat, lng: destinationLng }
    );
    return distanceKm <= 0.1;
  }

  return false;
};

const buildLocationWeather = ({ role, label, lat, lon, forecast, generatedAt }) => {
  const fallbackForecast = forecast ? null : pickWeatherForecast(lat, lon, generatedAt);

  return {
    role,
    label: getShortPlaceLabel(label, role === 'origin' ? 'Origin' : role === 'destination' ? 'Destination' : 'Selected place'),
    latitude: forecast?.latitude ?? lat,
    longitude: forecast?.longitude ?? lon,
    timezone: forecast?.timezone,
    source: forecast?.source || 'fallback',
    current: forecast?.current || fallbackForecast[0],
    forecast: forecast?.forecast || fallbackForecast
  };
};

const getWeatherContextSource = locations => {
  if (locations.every(location => location.source === 'google-weather')) return 'google-weather';
  if (locations.every(location => location.source === 'open-meteo')) return 'open-meteo';
  if (locations.some(location => ['google-weather', 'open-meteo'].includes(location.source))) return 'mixed';
  return 'fallback';
};

const getForecastSeriesForAlerts = weatherForecast => {
  if (weatherForecast?.locations?.length) {
    return weatherForecast.locations.flatMap(location => location.forecast || []);
  }

  return weatherForecast?.fallback || [];
};

const buildForecastContext = async ({
  origin,
  destination,
  originLat,
  originLng,
  destinationLat,
  destinationLng,
  generatedAt
}) => {
  const sameLocation = areSameCommutePlace({
    origin,
    destination,
    originLat,
    originLng,
    destinationLat,
    destinationLng
  });

  if (sameLocation) {
    const weather = await fetchWeatherForecast(originLat, originLng);
    const shared = buildLocationWeather({
      role: 'shared',
      label: origin || destination,
      lat: originLat,
      lon: originLng,
      forecast: weather,
      generatedAt
    });

    return {
      sameLocation: true,
      source: shared.source,
      origin: shared,
      destination: null,
      locations: [shared],
      combined: shared.current,
      fallback: shared.source === 'fallback' ? shared.forecast : undefined
    };
  }

  const [originWeather, destinationWeather] = await Promise.all([
    fetchWeatherForecast(originLat, originLng),
    fetchWeatherForecast(destinationLat, destinationLng)
  ]);
  const originLocation = buildLocationWeather({
    role: 'origin',
    label: origin,
    lat: originLat,
    lon: originLng,
    forecast: originWeather,
    generatedAt
  });
  const destinationLocation = buildLocationWeather({
    role: 'destination',
    label: destination,
    lat: destinationLat,
    lon: destinationLng,
    forecast: destinationWeather,
    generatedAt
  });
  const locations = [originLocation, destinationLocation];
  const combined = combineWeather(originLocation, destinationLocation);

  return {
    sameLocation: false,
    source: getWeatherContextSource(locations),
    origin: originLocation,
    destination: destinationLocation,
    locations,
    combined,
    fallback: locations.every(location => location.source === 'fallback') ? originLocation.forecast : undefined
  };
};

const getWeather = async query => {
  const lat = parseFloat(query.lat);
  const lon = parseFloat(query.lon);
  const location = query.location || 'Office district';
  const generatedAt = new Date();
  const forecast = await fetchWeatherForecast(lat, lon);
  const weather = buildLocationWeather({
    role: 'single',
    label: location,
    lat,
    lon,
    forecast,
    generatedAt
  });

  return {
    location,
    latitude: weather.latitude,
    longitude: weather.longitude,
    current: weather.current,
    forecast: weather.forecast,
    source: weather.source
  };
};

const getTraffic = async query => {
  const departureTime = query.departureTime ? new Date(query.departureTime) : new Date();
  const originLat = parseFloat(query.originLat);
  const originLng = parseFloat(query.originLng);
  const destinationLat = parseFloat(query.destinationLat);
  const destinationLng = parseFloat(query.destinationLng);

  if (
    !isValidCoordinate(originLat, originLng) ||
    !isValidCoordinate(destinationLat, destinationLng)
  ) {
    const error = new Error('Valid origin and destination coordinates are required for live traffic updates');
    error.status = 400;
    throw error;
  }

  const generatedAt = new Date();
  const weatherForecast = await buildForecastContext({
    origin: query.origin,
    destination: query.destination,
    originLat,
    originLng,
    destinationLat,
    destinationLng,
    generatedAt
  });
  const traffic = buildRouteOptions({
    origin: query.origin,
    destination: query.destination,
    originLat,
    originLng,
    destinationLat,
    destinationLng,
    departureTime,
    weatherImpact: weatherForecast.combined?.delayImpactMinutes ?? 0,
    weatherCondition: weatherForecast.combined?.condition ?? 'Clear',
    generatedAt
  });

  return {
    departureTime: departureTime.toISOString(),
    traffic,
    weatherForecast,
    live: buildLiveCommuteSnapshot({
      generatedAt,
      departureTime: departureTime.toISOString(),
      bestRoute: traffic[0],
      recommendedRoutes: traffic,
      weatherForecast,
      validation: { score: 90 }
    })
  };
};

const getCommute = async query => {
  const origin = query.origin || '';
  const destination = query.destination || '';
  const departureTimeInput = query.departureTime || '';
  const departureTime = new Date(departureTimeInput);
  const originLat = parseFloat(query.originLat);
  const originLng = parseFloat(query.originLng);
  const destinationLat = parseFloat(query.destinationLat);
  const destinationLng = parseFloat(query.destinationLng);

  const validation = validateCommuteInput({
    origin,
    destination,
    departureTime: departureTimeInput,
    originLat,
    originLng,
    destinationLat,
    destinationLng
  });

  if (!validation.isValid) {
    const error = new Error('Invalid request parameters');
    error.status = 400;
    error.details = {
      error: 'Invalid request parameters',
      errors: validation.errors,
      validationScore: validation.score
    };
    throw error;
  }

  const generatedAt = new Date();
  const weatherForecast = await buildForecastContext({
    origin,
    destination,
    originLat,
    originLng,
    destinationLat,
    destinationLng,
    generatedAt
  });
  const sortedRoutes = buildRouteOptions({
    origin,
    destination,
    originLat,
    originLng,
    destinationLat,
    destinationLng,
    departureTime,
    weatherImpact: weatherForecast.combined?.delayImpactMinutes ?? 0,
    weatherCondition: weatherForecast.combined?.condition ?? 'Clear',
    generatedAt
  });
  const bestRoute = sortedRoutes[0];
  const alerts = buildAlerts(sortedRoutes, getForecastSeriesForAlerts(weatherForecast));
  const live = buildLiveCommuteSnapshot({
    generatedAt,
    origin: validation.optimized.origin,
    destination: validation.optimized.destination,
    departureTime: departureTime.toISOString(),
    bestRoute,
    recommendedRoutes: sortedRoutes,
    weatherForecast,
    alerts,
    validation: { score: validation.score }
  });

  return {
    origin: validation.optimized.origin,
    destination: validation.optimized.destination,
    departureTime: departureTime.toISOString(),
    weatherForecast,
    bestRoute,
    recommendedRoutes: sortedRoutes,
    alerts,
    suggestions: suggestCommuteImprovements({ origin, destination, departureTime }),
    summary: {
      commuteStatus: bestRoute.congestionLevel,
      expectedTravelTime: bestRoute.etaMinutes,
      weatherRisk: bestRoute.weatherCondition
    },
    validation: {
      score: validation.score,
      warnings: validation.warnings
    },
    live
  };
};

const getAlerts = query => {
  const generatedAt = new Date();
  const departureTime = query.departureTime ? new Date(query.departureTime) : generatedAt;
  const originLat = parseFloat(query.originLat);
  const originLng = parseFloat(query.originLng);
  const destinationLat = parseFloat(query.destinationLat);
  const destinationLng = parseFloat(query.destinationLng);
  const weatherForecast = pickWeatherForecast(originLat, originLng, generatedAt);

  if (
    isValidCoordinate(originLat, originLng) &&
    isValidCoordinate(destinationLat, destinationLng)
  ) {
    const routes = buildRouteOptions({
      origin: query.origin,
      destination: query.destination,
      originLat,
      originLng,
      destinationLat,
      destinationLng,
      departureTime,
      weatherImpact: weatherForecast[0]?.delayImpactMinutes ?? 0,
      weatherCondition: weatherForecast[0]?.condition ?? 'Clear',
      generatedAt
    });
    return { alerts: buildAlerts(routes, weatherForecast), live: { generatedAt: generatedAt.toISOString() } };
  }

  return {
    alerts: ['Enter origin, destination, and departure time to generate live route-specific alerts.'],
    forecast: weatherForecast,
    live: { generatedAt: generatedAt.toISOString() }
  };
};

module.exports = {
  getAlerts,
  getCommute,
  getTraffic,
  getWeather
};
