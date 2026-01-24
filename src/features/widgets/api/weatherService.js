const MANUAL_LOCATION_KEY = 'weatherManualLocation';
const OPEN_METEO_WEATHER_ENDPOINT = 'https://api.open-meteo.com/v1/forecast';
const OPEN_METEO_GEOCODING_ENDPOINT = 'https://geocoding-api.open-meteo.com/v1';
const NOMINATIM_REVERSE_ENDPOINT = 'https://nominatim.openstreetmap.org/reverse';
const GEOLOCATION_OPTIONS = {
  enableHighAccuracy: true,
  timeout: 3500,
  maximumAge: 30 * 60 * 1000,
};

const OPEN_METEO_WEATHER_CODE_MAP = new Map([
  [0, '晴'],
  [1, '晴间多云'],
  [2, '多云'],
  [3, '阴'],
  [45, '雾'],
  [48, '冻雾'],
  [51, '毛毛雨'],
  [53, '小雨'],
  [55, '中雨'],
  [56, '冻雨'],
  [57, '冻雨'],
  [61, '小雨'],
  [63, '中雨'],
  [65, '大雨'],
  [66, '冻雨'],
  [67, '冻雨'],
  [71, '小雪'],
  [73, '中雪'],
  [75, '大雪'],
  [77, '雪粒'],
  [80, '阵雨'],
  [81, '阵雨'],
  [82, '暴雨'],
  [85, '阵雪'],
  [86, '阵雪'],
  [95, '雷暴'],
  [96, '雷暴伴雹'],
  [99, '强雷暴'],
]);

const toNumber = (value) => {
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
};

const clampNumber = (value, min, max) => Math.min(max, Math.max(min, value));

const isValidCoordinate = (value, min, max) => Number.isFinite(value) && value >= min && value <= max;

const getFallbackTimezone = () => {
  if (typeof Intl !== 'undefined') {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (tz) return tz;
  }
  return 'auto';
};

const safeJsonParse = (raw) => {
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
};

const normalizeText = (value) => (typeof value === 'string' ? value.trim() : '');

const buildLocationDisplay = (location) => {
  const district = normalizeText(location.admin3) || normalizeText(location.admin2);
  const city = normalizeText(location.admin2) || normalizeText(location.admin1) || normalizeText(location.name);
  const primary = district || city || normalizeText(location.name);

  const secondaryParts = [];
  if (city && city !== primary) secondaryParts.push(city);
  if (location.admin1 && location.admin1 !== primary && !secondaryParts.includes(location.admin1)) {
    secondaryParts.push(location.admin1);
  }
  if (location.country && location.country !== primary && !secondaryParts.includes(location.country)) {
    secondaryParts.push(location.country);
  }

  return {
    primary,
    secondary: secondaryParts.join(' · '),
    district,
    city,
  };
};

const isChinaLocation = (location) => {
  const code = normalizeText(location.countryCode).toUpperCase();
  if (code === 'CN' || code === 'CHN') return true;
  if (!Number.isFinite(location.latitude) || !Number.isFinite(location.longitude)) return false;
  return (
    location.latitude >= 3.5 &&
    location.latitude <= 53.6 &&
    location.longitude >= 73.4 &&
    location.longitude <= 135.1
  );
};

const normalizeLocation = (raw) => {
  const latitude = toNumber(raw?.latitude);
  const longitude = toNumber(raw?.longitude);
  if (!isValidCoordinate(latitude, -90, 90) || !isValidCoordinate(longitude, -180, 180)) {
    return null;
  }

  const location = {
    latitude,
    longitude,
    name: normalizeText(raw?.name),
    admin1: normalizeText(raw?.admin1),
    admin2: normalizeText(raw?.admin2),
    admin3: normalizeText(raw?.admin3),
    country: normalizeText(raw?.country || raw?.country_name),
    countryCode: normalizeText(raw?.countryCode || raw?.country_code),
    timezone: normalizeText(raw?.timezone) || getFallbackTimezone(),
  };

  location.display = buildLocationDisplay(location);
  location.isChina = isChinaLocation(location);
  return location;
};

const fetchJson = async (url, { signal, headers } = {}) => {
  const resp = await fetch(url, { signal, headers });
  if (!resp.ok) {
    throw new Error(`REQUEST_FAILED_${resp.status}`);
  }
  return resp.json();
};

const pickFirstText = (...values) => values.map(normalizeText).find(Boolean) || '';

const normalizeOpenMeteoReverse = (payload) => {
  if (!payload) return null;
  return {
    name: normalizeText(payload.name),
    admin1: normalizeText(payload.admin1),
    admin2: normalizeText(payload.admin2),
    admin3: normalizeText(payload.admin3),
    country: normalizeText(payload.country),
    country_code: normalizeText(payload.country_code),
    timezone: normalizeText(payload.timezone),
  };
};

const normalizeNominatimReverse = (payload) => {
  if (!payload) return null;
  const address = payload.address || {};
  return {
    name: pickFirstText(
      payload.name,
      address.neighbourhood,
      address.suburb,
      address.city_district,
      address.district,
      address.county,
      address.city,
      address.town,
    ),
    admin1: pickFirstText(address.state, address.region, address.province),
    admin2: pickFirstText(address.city, address.town, address.municipality, address.state_district),
    admin3: pickFirstText(
      address.city_district,
      address.district,
      address.county,
      address.suburb,
      address.neighbourhood,
    ),
    country: normalizeText(address.country),
    country_code: normalizeText(address.country_code),
  };
};

const mergeReverseResults = (primary, fallback) => {
  if (!primary && !fallback) return null;
  return {
    name: primary?.name || fallback?.name || '',
    admin1: primary?.admin1 || fallback?.admin1 || '',
    admin2: primary?.admin2 || fallback?.admin2 || '',
    admin3: primary?.admin3 || fallback?.admin3 || '',
    country: primary?.country || fallback?.country || '',
    country_code: primary?.country_code || fallback?.country_code || '',
    timezone: primary?.timezone || fallback?.timezone || '',
  };
};

const fetchOpenMeteoReverse = async ({ latitude, longitude, signal }) => {
  const url = new URL(`${OPEN_METEO_GEOCODING_ENDPOINT}/reverse`);
  url.searchParams.set('latitude', latitude);
  url.searchParams.set('longitude', longitude);
  url.searchParams.set('language', 'zh');
  url.searchParams.set('timezone', 'auto');
  const data = await fetchJson(url, { signal });
  if (!Array.isArray(data?.results) || data.results.length === 0) {
    return null;
  }
  return normalizeOpenMeteoReverse(data.results[0]);
};

const fetchNominatimReverse = async ({ latitude, longitude, signal }) => {
  const url = new URL(NOMINATIM_REVERSE_ENDPOINT);
  url.searchParams.set('lat', latitude);
  url.searchParams.set('lon', longitude);
  url.searchParams.set('format', 'jsonv2');
  url.searchParams.set('zoom', '18');
  url.searchParams.set('accept-language', 'zh-CN');
  const data = await fetchJson(url, {
    signal,
    headers: { 'Accept-Language': 'zh-CN' },
  });
  return normalizeNominatimReverse(data);
};

const fetchReverseGeocode = async ({ latitude, longitude, signal }) => {
  let openMeteo = null;
  let nominatim = null;

  try {
    openMeteo = await fetchOpenMeteoReverse({ latitude, longitude, signal });
  } catch {
    openMeteo = null;
  }

  if (!openMeteo || !openMeteo.admin3) {
    try {
      nominatim = await fetchNominatimReverse({ latitude, longitude, signal });
    } catch {
      nominatim = null;
    }
  }

  return mergeReverseResults(openMeteo, nominatim);
};

const fetchIpLocation = async ({ signal }) => {
  const providers = [
    {
      url: 'https://ipapi.co/json/',
      map: (payload) => ({
        latitude: payload?.latitude,
        longitude: payload?.longitude,
        name: payload?.city,
        admin1: payload?.region,
        country: payload?.country_name,
        countryCode: payload?.country_code,
        timezone: payload?.timezone,
      }),
    },
    {
      url: 'https://ipwho.is/',
      map: (payload) => ({
        latitude: payload?.latitude,
        longitude: payload?.longitude,
        name: payload?.city,
        admin1: payload?.region,
        country: payload?.country,
        countryCode: payload?.country_code,
        timezone: payload?.timezone,
      }),
    },
    {
      url: 'https://ipinfo.io/json',
      map: (payload) => {
        const loc = typeof payload?.loc === 'string' ? payload.loc.split(',') : [];
        const [lat, lon] = loc;
        return {
          latitude: lat,
          longitude: lon,
          name: payload?.city,
          admin1: payload?.region,
          country: payload?.country,
          countryCode: payload?.country,
          timezone: payload?.timezone,
        };
      },
    },
  ];

  let lastError = null;
  for (const provider of providers) {
    try {
      const payload = await fetchJson(provider.url, { signal });
      const mapped = provider.map(payload);
      const normalized = normalizeLocation(mapped);
      if (normalized) return normalized;
    } catch (err) {
      lastError = err;
    }
  }

  if (lastError) throw lastError;
  throw new Error('IP_LOCATION_UNAVAILABLE');
};

const resolveGeolocationCoordinates = ({ signal }) =>
  new Promise((resolve, reject) => {
    if (!navigator?.geolocation) {
      reject(new Error('GEOLOCATION_UNSUPPORTED'));
      return;
    }
    let settled = false;
    const handleAbort = () => {
      if (settled) return;
      settled = true;
      reject(new Error('GEOLOCATION_ABORTED'));
    };
    if (signal) {
      if (signal.aborted) {
        handleAbort();
        return;
      }
      signal.addEventListener('abort', handleAbort, { once: true });
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        if (settled) return;
        settled = true;
        if (signal) signal.removeEventListener('abort', handleAbort);
        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });
      },
      (error) => {
        if (settled) return;
        settled = true;
        if (signal) signal.removeEventListener('abort', handleAbort);
        reject(error || new Error('GEOLOCATION_FAILED'));
      },
      GEOLOCATION_OPTIONS,
    );
  });

const resolveGeolocationPermissionState = async () => {
  if (!navigator?.permissions?.query) return 'unknown';
  try {
    const status = await navigator.permissions.query({ name: 'geolocation' });
    return status?.state || 'unknown';
  } catch {
    return 'unknown';
  }
};

const resolveAutoLocation = async ({ signal }) => {
  let coordinates = null;
  let ipLocation = null;

  const permissionState = await resolveGeolocationPermissionState();
  if (permissionState !== 'denied') {
    try {
      coordinates = await resolveGeolocationCoordinates({ signal });
    } catch {
      coordinates = null;
    }
  }

  if (!coordinates) {
    ipLocation = await fetchIpLocation({ signal });
    coordinates = ipLocation
      ? { latitude: ipLocation.latitude, longitude: ipLocation.longitude }
      : null;
  }

  if (!coordinates) {
    throw new Error('LOCATION_UNAVAILABLE');
  }

  const reverse = await fetchReverseGeocode({
    latitude: coordinates.latitude,
    longitude: coordinates.longitude,
    signal,
  });

  const merged = {
    latitude: coordinates.latitude,
    longitude: coordinates.longitude,
    name: reverse?.name || ipLocation?.name,
    admin1: reverse?.admin1 || ipLocation?.admin1,
    admin2: reverse?.admin2 || ipLocation?.admin2 || ipLocation?.name || '',
    admin3: reverse?.admin3 || '',
    country: reverse?.country || ipLocation?.country,
    countryCode: reverse?.country_code || ipLocation?.countryCode,
    timezone: reverse?.timezone || ipLocation?.timezone,
  };

  const normalized = normalizeLocation(merged);
  if (!normalized) {
    throw new Error('LOCATION_INVALID');
  }
  return normalized;
};

const resolveWindDirection = (degrees) => {
  const deg = toNumber(degrees);
  if (!Number.isFinite(deg)) return '';
  const directions = ['北', '东北', '东', '东南', '南', '西南', '西', '西北'];
  const index = Math.round(clampNumber(deg, 0, 360) / 45) % directions.length;
  return directions[index];
};

const resolveOpenMeteoCondition = (code) => {
  const numeric = toNumber(code);
  if (!Number.isFinite(numeric)) return '';
  return OPEN_METEO_WEATHER_CODE_MAP.get(numeric) || '多云';
};

const buildOpenMeteoUrl = ({ latitude, longitude, timezone }, { model } = {}) => {
  const url = new URL(OPEN_METEO_WEATHER_ENDPOINT);
  url.searchParams.set('latitude', latitude);
  url.searchParams.set('longitude', longitude);
  url.searchParams.set(
    'current',
    [
      'temperature_2m',
      'relative_humidity_2m',
      'apparent_temperature',
      'precipitation',
      'weather_code',
      'wind_speed_10m',
      'wind_direction_10m',
      'is_day',
    ].join(','),
  );
  url.searchParams.set(
    'hourly',
    ['temperature_2m', 'weather_code', 'precipitation_probability'].join(','),
  );
  url.searchParams.set(
    'daily',
    [
      'temperature_2m_max',
      'temperature_2m_min',
      'weather_code',
      'sunrise',
      'sunset',
      'precipitation_probability_max',
    ].join(','),
  );
  url.searchParams.set('timezone', timezone || 'auto');
  url.searchParams.set('forecast_days', '6');
  if (model) {
    url.searchParams.set('models', model);
  }
  return url;
};

const pickHourlyForecast = (hourly, nowTime, limit = 8) => {
  const times = Array.isArray(hourly?.time) ? hourly.time : [];
  if (!times.length) return [];
  const startIndex = times.findIndex((time) => time >= nowTime);
  const index = startIndex === -1 ? 0 : startIndex;
  const slice = times.slice(index, index + limit);
  return slice.map((time, offset) => {
    const idx = index + offset;
    return {
      time,
      temperature: toNumber(hourly?.temperature_2m?.[idx]),
      weatherCode: toNumber(hourly?.weather_code?.[idx]),
      conditionText: resolveOpenMeteoCondition(hourly?.weather_code?.[idx]),
      precipitationProbability: toNumber(hourly?.precipitation_probability?.[idx]),
    };
  });
};

const parseDailyForecast = (daily) => {
  const times = Array.isArray(daily?.time) ? daily.time : [];
  return times.map((date, index) => ({
    date,
    tempMax: toNumber(daily?.temperature_2m_max?.[index]),
    tempMin: toNumber(daily?.temperature_2m_min?.[index]),
    weatherCode: toNumber(daily?.weather_code?.[index]),
    conditionText: resolveOpenMeteoCondition(daily?.weather_code?.[index]),
    sunrise: daily?.sunrise?.[index],
    sunset: daily?.sunset?.[index],
    precipitationProbability: toNumber(daily?.precipitation_probability_max?.[index]),
  }));
};

const normalizeWeatherData = ({ payload, location, source }) => {
  const current = payload?.current || {};
  const conditionText = resolveOpenMeteoCondition(current.weather_code);
  const windDirectionText = resolveWindDirection(current.wind_direction_10m);
  const windSpeed = toNumber(current.wind_speed_10m);

  return {
    source,
    location,
    updatedAt: current.time || new Date().toISOString(),
    current: {
      time: current.time || '',
      temperature: toNumber(current.temperature_2m),
      feelsLike: toNumber(current.apparent_temperature),
      humidity: toNumber(current.relative_humidity_2m),
      precipitation: toNumber(current.precipitation),
      weatherCode: toNumber(current.weather_code),
      conditionText,
      windSpeed,
      windDirection: toNumber(current.wind_direction_10m),
      windDirectionText,
      windLabel: windSpeed != null
        ? `${windDirectionText ? `${windDirectionText}风 ` : ''}${windSpeed}m/s`
        : '',
    },
    hourly: pickHourlyForecast(payload?.hourly, current.time || ''),
    daily: parseDailyForecast(payload?.daily),
  };
};

const fetchOpenMeteoWeather = async ({ location, model, signal }) => {
  const url = buildOpenMeteoUrl(location, { model });
  const payload = await fetchJson(url, { signal });
  return normalizeWeatherData({
    payload,
    location,
    source: model ? 'cma' : 'open-meteo',
  });
};

const normalizeManualLocation = (input) => normalizeLocation(input || {});

export const readManualLocation = () => {
  if (typeof localStorage === 'undefined') return null;
  const parsed = safeJsonParse(localStorage.getItem(MANUAL_LOCATION_KEY));
  return normalizeManualLocation(parsed);
};

export const storeManualLocation = (location) => {
  if (typeof localStorage === 'undefined') return null;
  const normalized = normalizeManualLocation(location);
  if (!normalized) return null;
  const safePayload = {
    latitude: normalized.latitude,
    longitude: normalized.longitude,
    name: normalized.name,
    admin1: normalized.admin1,
    admin2: normalized.admin2,
    admin3: normalized.admin3,
    country: normalized.country,
    countryCode: normalized.countryCode,
    timezone: normalized.timezone,
  };
  localStorage.setItem(MANUAL_LOCATION_KEY, JSON.stringify(safePayload));
  return normalized;
};

export const clearManualLocation = () => {
  if (typeof localStorage === 'undefined') return;
  localStorage.removeItem(MANUAL_LOCATION_KEY);
};

export const fetchWeatherBundle = async ({ signal, manualLocation }) => {
  const location = manualLocation
    ? normalizeManualLocation(manualLocation)
    : await resolveAutoLocation({ signal });

  if (!location) {
    throw new Error('LOCATION_INVALID');
  }

  if (location.isChina) {
    try {
      return await fetchOpenMeteoWeather({
        location,
        model: 'cma_grapes_global',
        signal,
      });
    } catch (error) {
      return fetchOpenMeteoWeather({ location, signal });
    }
  }

  return fetchOpenMeteoWeather({ location, signal });
};

export const searchWeatherLocations = async ({ query, signal }) => {
  const keyword = normalizeText(query);
  if (!keyword) return [];
  const url = new URL(`${OPEN_METEO_GEOCODING_ENDPOINT}/search`);
  url.searchParams.set('name', keyword);
  url.searchParams.set('count', '8');
  url.searchParams.set('language', 'zh');
  url.searchParams.set('format', 'json');
  const payload = await fetchJson(url, { signal });
  if (!Array.isArray(payload?.results)) return [];
  return payload.results
    .map((result) => normalizeLocation(result))
    .filter(Boolean);
};

export const buildLocationLabel = (location) => {
  if (!location) return { primary: '', secondary: '' };
  return location.display || buildLocationDisplay(location);
};
