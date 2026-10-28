import {
  WiCloudy,
  WiDayCloudy,
  WiDaySunny,
  WiFog,
  WiRain,
  WiSnowflakeCold,
  WiThunderstorm,
} from 'react-icons/wi';
import variables from 'config/variables';
import { toWeatherNumber } from './weatherNumbers';

const THEMES = {
  sunny: {
    accent: '#FF9500',
    glow: 'rgba(255, 149, 0, 0.25)',
    gradStart: 'rgba(255, 183, 77, 0.14)',
    gradEnd: 'rgba(255, 111, 0, 0.06)',
  },
  cloudy: {
    accent: '#8E8E93',
    glow: 'rgba(142, 142, 147, 0.18)',
    gradStart: 'rgba(174, 174, 178, 0.10)',
    gradEnd: 'rgba(142, 142, 147, 0.05)',
  },
  rainy: {
    accent: '#32ADE6',
    glow: 'rgba(50, 173, 230, 0.22)',
    gradStart: 'rgba(50, 173, 230, 0.12)',
    gradEnd: 'rgba(25, 118, 210, 0.06)',
  },
  thunder: {
    accent: '#AF52DE',
    glow: 'rgba(175, 82, 222, 0.22)',
    gradStart: 'rgba(175, 82, 222, 0.10)',
    gradEnd: 'rgba(94, 53, 177, 0.06)',
  },
  snowy: {
    accent: '#5AC8FA',
    glow: 'rgba(90, 200, 250, 0.22)',
    gradStart: 'rgba(179, 229, 252, 0.14)',
    gradEnd: 'rgba(90, 200, 250, 0.06)',
  },
  foggy: {
    accent: '#8E8E93',
    glow: 'rgba(142, 142, 147, 0.16)',
    gradStart: 'rgba(174, 174, 178, 0.10)',
    gradEnd: 'rgba(142, 142, 147, 0.04)',
  },
  fallback: {
    accent: '#007AFF',
    glow: 'rgba(0, 122, 255, 0.18)',
    gradStart: 'rgba(0, 122, 255, 0.10)',
    gradEnd: 'rgba(0, 122, 255, 0.04)',
  },
};

const build = (label, Icon, themeKey) => ({
  label,
  Icon,
  theme: themeKey,
  ...THEMES[themeKey],
});

const getThemeFromCode = (weatherCode) => {
  const code = toWeatherNumber(weatherCode);
  if (code === null) return '';
  if ([95, 96, 99].includes(code)) return 'thunder';
  if ([71, 73, 75, 77, 85, 86].includes(code)) return 'snowy';
  if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return 'rainy';
  if ([45, 48].includes(code)) return 'foggy';
  if ([1, 2].includes(code)) return 'cloudy';
  if (code === 3) return 'cloudy';
  if (code === 0) return 'sunny';
  return '';
};

const getWeatherVisual = (conditionText, weatherCode) => {
  const raw = typeof conditionText === 'string' ? conditionText.trim() : '';
  const text = raw.replace(/\s+/g, '').toLowerCase();
  const codeTheme = getThemeFromCode(weatherCode);
  const label = raw || variables.getMessage('widgets.weather.conditions.unknown');

  if (codeTheme === 'thunder') return build(label, WiThunderstorm, codeTheme);
  if (codeTheme === 'snowy') return build(label, WiSnowflakeCold, codeTheme);
  if (codeTheme === 'rainy') return build(label, WiRain, codeTheme);
  if (codeTheme === 'foggy') return build(label, WiFog, codeTheme);
  if (codeTheme === 'cloudy') {
    return build(label, toWeatherNumber(weatherCode) === 3 ? WiCloudy : WiDayCloudy, codeTheme);
  }
  if (codeTheme === 'sunny') return build(label, WiDaySunny, codeTheme);

  if (text.includes('雷') || text.includes('thunder')) return build(label, WiThunderstorm, 'thunder');
  if (text.includes('雪') || text.includes('snow')) return build(label, WiSnowflakeCold, 'snowy');
  if (text.includes('雨') || text.includes('rain') || text.includes('drizzle')) return build(label, WiRain, 'rainy');
  if (text.includes('雾') || text.includes('霾') || text.includes('fog')) return build(label, WiFog, 'foggy');

  const hasSun = text.includes('晴') || text.includes('clear') || text.includes('sun');
  const hasCloud = text.includes('多云') || text.includes('云') || text.includes('阴')
    || text.includes('cloud') || text.includes('overcast');

  if (hasSun && hasCloud) return build(label, WiDayCloudy, 'cloudy');
  if (hasCloud) return build(label, WiCloudy, 'cloudy');
  if (hasSun) return build(label, WiDaySunny, 'sunny');

  return build(label, WiCloudy, 'fallback');
};

export { getWeatherVisual };
