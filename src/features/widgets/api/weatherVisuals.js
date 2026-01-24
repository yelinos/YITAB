import {
  MdCloud,
  MdGrain,
  MdSevereCold,
  MdThunderstorm,
  MdWbSunny,
} from 'react-icons/md';

const getWeatherVisual = (conditionText) => {
  const raw = typeof conditionText === 'string' ? conditionText.trim() : '';
  const text = raw.replace(/\s+/g, '');

  if (text.includes('雷')) return { label: raw || '雷雨', Icon: MdThunderstorm };
  if (text.includes('雪')) return { label: raw || '下雪', Icon: MdSevereCold };
  if (text.includes('雨')) return { label: raw || '下雨', Icon: MdGrain };
  if (text.includes('雾') || text.includes('霾')) return { label: raw || '雾霾', Icon: MdCloud };
  const hasSun = text.includes('晴');
  const hasCloud = text.includes('多云') || text.includes('云') || text.includes('阴');
  if (hasSun && hasCloud) return { label: raw || '多云', Icon: MdCloud };
  if (hasCloud) return { label: raw || '多云', Icon: MdCloud };
  if (hasSun) return { label: raw || '晴', Icon: MdWbSunny };
  return { label: raw || '天气', Icon: MdCloud };
};

export { getWeatherVisual };
