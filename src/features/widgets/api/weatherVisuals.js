import {
  WiCloudy,
  WiDayCloudy,
  WiDaySunny,
  WiFog,
  WiRain,
  WiSnowflakeCold,
  WiThunderstorm,
} from 'react-icons/wi';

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

const getWeatherVisual = (conditionText) => {
  const raw = typeof conditionText === 'string' ? conditionText.trim() : '';
  const text = raw.replace(/\s+/g, '');

  if (text.includes('雷')) return build(raw || '雷雨', WiThunderstorm, 'thunder');
  if (text.includes('雪')) return build(raw || '下雪', WiSnowflakeCold, 'snowy');
  if (text.includes('雨')) return build(raw || '下雨', WiRain, 'rainy');
  if (text.includes('雾') || text.includes('霾')) return build(raw || '雾霾', WiFog, 'foggy');

  const hasSun = text.includes('晴');
  const hasCloud = text.includes('多云') || text.includes('云') || text.includes('阴');

  if (hasSun && hasCloud) return build(raw || '多云', WiDayCloudy, 'cloudy');
  if (hasCloud) return build(raw || '多云', WiCloudy, 'cloudy');
  if (hasSun) return build(raw || '晴', WiDaySunny, 'sunny');

  return build(raw || '天气', WiCloudy, 'fallback');
};

export { getWeatherVisual };
