import variables from 'config/variables';

const WEATHER_CONDITION_KEYS = new Map([
  [0, 'clear'],
  [1, 'mainly_clear'],
  [2, 'partly_cloudy'],
  [3, 'overcast'],
  [45, 'fog'],
  [48, 'rime_fog'],
  [51, 'drizzle'],
  [53, 'drizzle'],
  [55, 'drizzle'],
  [56, 'freezing_rain'],
  [57, 'freezing_rain'],
  [61, 'rain_light'],
  [63, 'rain_moderate'],
  [65, 'rain_heavy'],
  [66, 'freezing_rain'],
  [67, 'freezing_rain'],
  [71, 'snow_light'],
  [73, 'snow_moderate'],
  [75, 'snow_heavy'],
  [77, 'snow_grains'],
  [80, 'rain_showers'],
  [81, 'rain_showers'],
  [82, 'rain_showers_heavy'],
  [85, 'snow_showers'],
  [86, 'snow_showers'],
  [95, 'thunderstorm'],
  [96, 'thunderstorm_hail'],
  [99, 'thunderstorm_hail'],
]);

const WIND_DIRECTION_KEYS = ['n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw'];

const toFiniteNumber = (value) => {
  if (value == null || value === '') return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
};

export const getWeatherLocale = () => {
  const languageCode = variables.languagecode || 'en_GB';
  const isChinese = languageCode.startsWith('zh');
  return {
    apiLanguage: isChinese ? 'zh' : 'en',
    browserLocale: isChinese ? 'zh-CN' : 'en-GB',
  };
};

export const getWeatherConditionText = (code) => {
  const numericCode = toFiniteNumber(code);
  const key = WEATHER_CONDITION_KEYS.get(numericCode) || 'unknown';
  return variables.getMessage(`widgets.weather.conditions.${key}`);
};

export const getWindDirectionText = (degrees) => {
  const numericDegrees = toFiniteNumber(degrees);
  if (numericDegrees == null) return '';
  const normalizedDegrees = ((numericDegrees % 360) + 360) % 360;
  const index = Math.round(normalizedDegrees / 45) % WIND_DIRECTION_KEYS.length;
  return variables.getMessage(`widgets.weather.wind_directions.${WIND_DIRECTION_KEYS[index]}`);
};

export const getWindLabel = ({ degrees, speed }) => {
  const numericSpeed = toFiniteNumber(speed);
  if (numericSpeed == null) return '';
  const direction = getWindDirectionText(degrees);
  const key = direction ? 'wind_label' : 'wind_speed';
  return variables.getMessage(`widgets.weather.${key}`, {
    direction,
    speed: numericSpeed,
  });
};
