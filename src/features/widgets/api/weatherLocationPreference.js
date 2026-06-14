import { local as localStorage } from 'utils/storage';

const WEATHER_LOCATION_MODE_KEY = 'weatherLocationMode';
const WEATHER_LOCATION_MODE_AUTO = 'auto';
const WEATHER_LOCATION_MODE_MANUAL = 'manual';

const normalizeWeatherLocationMode = (value) => {
  return value === WEATHER_LOCATION_MODE_MANUAL
    ? WEATHER_LOCATION_MODE_MANUAL
    : WEATHER_LOCATION_MODE_AUTO;
};

export const readWeatherLocationMode = () => {
  return normalizeWeatherLocationMode(localStorage.get(WEATHER_LOCATION_MODE_KEY));
};

export const storeWeatherLocationMode = (mode) => {
  const nextMode = normalizeWeatherLocationMode(mode);
  localStorage.set(WEATHER_LOCATION_MODE_KEY, nextMode);
  return nextMode;
};

export {
  WEATHER_LOCATION_MODE_AUTO,
  WEATHER_LOCATION_MODE_KEY,
  WEATHER_LOCATION_MODE_MANUAL,
  normalizeWeatherLocationMode,
};
