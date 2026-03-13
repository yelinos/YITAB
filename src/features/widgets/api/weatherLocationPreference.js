const WEATHER_LOCATION_MODE_KEY = 'weatherLocationMode';
const WEATHER_LOCATION_MODE_AUTO = 'auto';
const WEATHER_LOCATION_MODE_MANUAL = 'manual';

const normalizeWeatherLocationMode = (value) => {
  return value === WEATHER_LOCATION_MODE_MANUAL
    ? WEATHER_LOCATION_MODE_MANUAL
    : WEATHER_LOCATION_MODE_AUTO;
};

export const readWeatherLocationMode = () => {
  if (typeof localStorage === 'undefined') return WEATHER_LOCATION_MODE_AUTO;
  return normalizeWeatherLocationMode(localStorage.getItem(WEATHER_LOCATION_MODE_KEY));
};

export const storeWeatherLocationMode = (mode) => {
  const nextMode = normalizeWeatherLocationMode(mode);
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(WEATHER_LOCATION_MODE_KEY, nextMode);
  }
  return nextMode;
};

export {
  WEATHER_LOCATION_MODE_AUTO,
  WEATHER_LOCATION_MODE_KEY,
  WEATHER_LOCATION_MODE_MANUAL,
  normalizeWeatherLocationMode,
};
