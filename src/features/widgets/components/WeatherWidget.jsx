import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  MdCloud,
  MdErrorOutline,
  MdGrain,
  MdMyLocation,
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

const extractTemperature = (tempText) => {
  if (typeof tempText !== 'string' || !tempText) {
    return null;
  }
  const matches = tempText.match(/-?\d+(?:\.\d+)?/g);
  if (!matches || matches.length === 0) {
    return null;
  }
  const numbers = matches.map((value) => Number(value)).filter(Number.isFinite);
  if (!numbers.length) return null;
  if (numbers.length === 1) return Math.round(numbers[0]);
  const average = numbers.reduce((sum, num) => sum + num, 0) / numbers.length;
  return Math.round(average);
};

const fetchWeather = async ({ signal }) => {
  const resp = await fetch('https://query.asilu.com/weather/baidu/', { signal });
  if (!resp.ok) {
    throw new Error(`天气请求失败 (${resp.status})`);
  }
  const data = await resp.json();
  const today = Array.isArray(data?.weather) ? data.weather[0] : null;
  const temperature = extractTemperature(today?.temp);
  const condition = typeof today?.weather === 'string' ? today.weather : '';
  const city = typeof data?.city === 'string' ? data.city : '';
  if (!Number.isFinite(temperature)) {
    throw new Error('天气数据异常');
  }
  return { city, temperature, condition };
};

const WeatherWidget = memo(function WeatherWidget() {
  const [state, setState] = useState({ status: 'idle', temperature: null, condition: '', city: '', error: null });
  const abortRef = useRef(null);
  const refreshTimerRef = useRef(null);

  const runFetch = useCallback(async () => {
    if (abortRef.current) {
      abortRef.current.abort();
    }
    const controller = new AbortController();
    abortRef.current = controller;

    setState({ status: 'loading', temperature: null, condition: '', city: '', error: null });
    try {
      const result = await fetchWeather({ signal: controller.signal });
      setState({
        status: 'ready',
        temperature: result.temperature,
        condition: result.condition,
        city: result.city,
        error: null,
      });
    } catch (err) {
      if (controller.signal.aborted) {
        return;
      }
      setState({
        status: 'error',
        temperature: null,
        condition: '',
        city: '',
        error: err?.message || '获取天气失败',
      });
    }
  }, []);

  useEffect(() => {
    runFetch();
    refreshTimerRef.current = window.setInterval(runFetch, 10 * 60 * 1000);
    return () => {
      if (abortRef.current) abortRef.current.abort();
      if (refreshTimerRef.current) window.clearInterval(refreshTimerRef.current);
    };
  }, [runFetch]);

  const visual = useMemo(() => getWeatherVisual(state.condition), [state.condition]);
  const Icon = visual.Icon;
  const tempText = state.temperature != null ? `${state.temperature}°` : '--';

  return (
    <button
      type="button"
      className={`widget widget-weather ${state.status}`}
      onClick={(e) => {
        e.stopPropagation();
        runFetch();
      }}
      title="点击刷新天气"
    >
      <div className="widget-header">
        <Icon />
        <span>天气</span>
        <span className="widget-header-spacer" />
        <MdMyLocation className="widget-header-action" />
      </div>

      {state.status === 'ready' ? (
        <>
          <div className="widget-weather-main">
            <div className="widget-weather-temp">{tempText}</div>
            <div className="widget-weather-label">{visual.label}</div>
          </div>
          <div className="widget-sub">{state.city ? state.city : '基于 IP 定位'}</div>
        </>
      ) : state.status === 'loading' ? (
        <>
          <div className="widget-weather-main">
            <div className="widget-weather-temp">{tempText}</div>
            <div className="widget-weather-label">获取中…</div>
          </div>
          <div className="widget-sub">正在请求天气</div>
        </>
      ) : (
        <>
          <div className="widget-weather-main">
          <div className="widget-weather-temp">--</div>
          <div className="widget-weather-label">不可用</div>
        </div>
        <div className="widget-sub widget-error">
          <MdErrorOutline />
          <span>{state.error || '获取失败'}</span>
        </div>
      </>
    )}
  </button>
);
});

WeatherWidget.displayName = 'WeatherWidget';

export { WeatherWidget as default, WeatherWidget };
