import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  MdAir,
  MdErrorOutline,
  MdLocationOn,
  MdSouth,
  MdWaterDrop,
} from 'react-icons/md';

import variables from 'config/variables';
import {
  buildLocationLabel,
  clearManualLocation,
  fetchWeatherBundle,
  readManualLocation,
  storeManualLocation,
} from '../api/weatherService';
import {
  readWeatherLocationMode,
  storeWeatherLocationMode,
  WEATHER_LOCATION_MODE_AUTO,
  WEATHER_LOCATION_MODE_MANUAL,
} from '../api/weatherLocationPreference';
import { searchWeatherLocations } from '../api/weatherLocationSearch';
import { getWeatherVisual } from '../api/weatherVisuals';
import WeatherDetailPanel from './WeatherDetailPanel';
import useWidgetDisplayMode from './useWidgetDisplayMode';

const WEATHER_CACHE_KEY = 'weatherCache';
const WEATHER_SESSION_KEY = 'weatherSessionId';
let cachedSessionId = null;

const safeStorageParse = (raw) => {
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
};

const resolveSessionStorageArea = () => {
  if (globalThis?.chrome?.storage?.session) return globalThis.chrome.storage.session;
  if (globalThis?.browser?.storage?.session) return globalThis.browser.storage.session;
  return null;
};

const resolveWeatherSessionId = async () => {
  if (cachedSessionId) return cachedSessionId;
  const storageArea = resolveSessionStorageArea();
  if (storageArea) {
    try {
      const result = await storageArea.get(WEATHER_SESSION_KEY);
      const existing = result?.[WEATHER_SESSION_KEY];
      if (existing) {
        cachedSessionId = existing;
        return existing;
      }
      const next = `${Date.now()}_${Math.random().toString(16).slice(2)}`;
      await storageArea.set({ [WEATHER_SESSION_KEY]: next });
      cachedSessionId = next;
      return next;
    } catch {
      cachedSessionId = null;
    }
  }
  if (typeof sessionStorage === 'undefined') return null;
  const existing = sessionStorage.getItem(WEATHER_SESSION_KEY);
  if (existing) {
    cachedSessionId = existing;
    return existing;
  }
  const next = `${Date.now()}_${Math.random().toString(16).slice(2)}`;
  sessionStorage.setItem(WEATHER_SESSION_KEY, next);
  cachedSessionId = next;
  return next;
};

const readWeatherCache = async () => {
  if (typeof localStorage === 'undefined') return null;
  const sessionId = await resolveWeatherSessionId();
  const cached = safeStorageParse(localStorage.getItem(WEATHER_CACHE_KEY));
  if (!cached || !sessionId || cached.sessionId !== sessionId) {
    localStorage.removeItem(WEATHER_CACHE_KEY);
    return null;
  }
  return cached.data || null;
};

const writeWeatherCache = async (data) => {
  if (typeof localStorage === 'undefined') return;
  const sessionId = await resolveWeatherSessionId();
  if (!sessionId) return;
  localStorage.setItem(WEATHER_CACHE_KEY, JSON.stringify({ sessionId, data }));
};

const clearWeatherCache = () => {
  if (typeof localStorage === 'undefined') return;
  localStorage.removeItem(WEATHER_CACHE_KEY);
};

const resolveWeatherWidgetMode = ({ width, height }) => {
  if (width < 280 || height < 150) return 'compact';
  if (width < 540 || height < 270) return 'medium';
  return 'large';
};

const WeatherWidget = memo(function WeatherWidget() {
  const [state, setState] = useState({
    status: 'idle',
    data: null,
    error: null,
  });
  const [detailOpen, setDetailOpen] = useState(false);
  const [manualLocation, setManualLocation] = useState(() => readManualLocation());
  const [locationMode, setLocationMode] = useState(() => readWeatherLocationMode());
  const [widgetRef, display] = useWidgetDisplayMode(resolveWeatherWidgetMode);
  const abortRef = useRef(null);
  const dataRef = useRef(null);

  useEffect(() => {
    dataRef.current = state.data;
  }, [state.data]);

  const runFetch = useCallback(async (overrideLocation) => {
    if (abortRef.current) abortRef.current.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    const hasSnapshot = Boolean(dataRef.current?.current);
    if (!hasSnapshot) {
      setState(prev => ({ ...prev, status: 'loading', error: null }));
    }
    try {
      const resolvedLocation = overrideLocation === undefined
        ? (locationMode === WEATHER_LOCATION_MODE_MANUAL ? manualLocation : null)
        : overrideLocation;
      const result = await fetchWeatherBundle({
        signal: controller.signal,
        manualLocation: resolvedLocation,
      });
      await writeWeatherCache(result);
      setState({ status: 'ready', data: result, error: null });
    } catch (err) {
      if (controller.signal.aborted) return;
      const hasSnapshot = Boolean(dataRef.current?.current);
      if (hasSnapshot) {
        setState(prev => ({ ...prev, status: 'ready', error: err?.message || 'FETCH_FAILED' }));
      } else {
        setState(prev => ({
          ...prev,
          status: 'error',
          error: err?.message || 'FETCH_FAILED',
        }));
      }
    }
  }, [locationMode, manualLocation]);

  useEffect(() => {
    let isMounted = true;
    const loadCache = async () => {
      const cached = await readWeatherCache();
      if (cached && isMounted) {
        setState({ status: 'ready', data: cached, error: null });
        return;
      }
      if (isMounted) {
        runFetch();
      }
    };
    loadCache();
    return () => {
      isMounted = false;
      if (abortRef.current) abortRef.current.abort();
    };
  }, [runFetch]);

  const locationLabel = useMemo(() => buildLocationLabel(state.data?.location), [state.data?.location]);
  const visual = useMemo(
    () => getWeatherVisual(state.data?.current?.conditionText),
    [state.data?.current?.conditionText],
  );
  const Icon = visual.Icon;
  const temperature = state.data?.current?.temperature;
  const humidity = state.data?.current?.humidity;
  const windSpeed = state.data?.current?.windSpeed;
  const windLabel = state.data?.current?.windLabel;
  const highTemp = state.data?.daily?.[0]?.tempMax;
  const lowTemp = state.data?.daily?.[0]?.tempMin;
  const tempText = Number.isFinite(temperature) ? `${Math.round(temperature)}°` : '--';
  const highText = Number.isFinite(highTemp) ? `${Math.round(highTemp)}°` : '--';
  const lowText = Number.isFinite(lowTemp) ? `${Math.round(lowTemp)}°` : '--';
  const humidityText = Number.isFinite(humidity)
    ? `${Math.round(humidity)}%`
    : '--';
  const windText = Number.isFinite(windSpeed)
    ? `${Math.round(windSpeed)}m/s`
    : (windLabel || '--');
  const hasData = Boolean(state.data?.current);
  const showError = state.status === 'error' && !hasData;
  const errorText = variables.getMessage('widgets.weather.error') || '不可用';
  const locationPrimary = locationLabel.primary || variables.getMessage('widgets.weather.locationing') || '定位中';
  const locationSecondary = locationLabel.secondary;
  const isCompact = display.mode === 'compact';
  const isLarge = display.mode === 'large';
  const isTight = display.width < 180 || display.height < 108;
  const isMicro = display.width < 150 || display.height < 120;

  const handleOpenDetail = useCallback((event) => {
    event.stopPropagation();
    setDetailOpen(true);
  }, []);

  const handleWidgetKeyDown = useCallback((event) => {
    if (event.key !== 'Enter' && event.key !== ' ') {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    setDetailOpen(true);
  }, []);

  const handleCloseDetail = useCallback(() => {
    setDetailOpen(false);
  }, []);

  const handleSelectLocation = useCallback((location) => {
    const stored = storeManualLocation(location);
    if (stored) {
      const nextMode = storeWeatherLocationMode(WEATHER_LOCATION_MODE_MANUAL);
      setManualLocation(stored);
      setLocationMode(nextMode);
      clearWeatherCache();
      runFetch(stored);
    }
  }, [runFetch]);

  const handleUseCurrentLocation = useCallback(() => {
    const nextMode = storeWeatherLocationMode(WEATHER_LOCATION_MODE_AUTO);
    clearManualLocation();
    setManualLocation(null);
    setLocationMode(nextMode);
    clearWeatherCache();
    runFetch(null);
  }, [runFetch]);

  const handlePinCurrentLocation = useCallback(() => {
    const currentLocation = dataRef.current?.location;
    const stored = storeManualLocation(currentLocation);
    if (!stored) return;
    const nextMode = storeWeatherLocationMode(WEATHER_LOCATION_MODE_MANUAL);
    setManualLocation(stored);
    setLocationMode(nextMode);
    clearWeatherCache();
    runFetch(stored);
  }, [runFetch]);

  return (
    <>
      <div
        ref={widgetRef}
        className={`widget widget-weather ${state.status} widget-weather-${display.mode}${isTight ? ' widget-weather-tight' : ''}${isMicro ? ' widget-weather-micro' : ''}`}
        role="button"
        tabIndex={0}
        aria-label={variables.getMessage('widgets.weather.detail.subtitle') || '打开天气详情'}
        onClick={handleOpenDetail}
        onKeyDown={handleWidgetKeyDown}
      >
        <div className="widget-orb widget-weather-orb" aria-hidden="true" />
        <div className="widget-weather-content">
        {!showError ? (
          <>
            <div className="widget-weather-top">
              <div className="widget-weather-location-block">
                <span className="widget-chip widget-chip-soft widget-weather-location-chip">
                  <MdLocationOn />
                  <span>{locationPrimary}</span>
                </span>
                {!isCompact && locationSecondary ? (
                  <span className="widget-weather-location-secondary">{locationSecondary}</span>
                ) : null}
              </div>
              {!isCompact && !isMicro ? (
                <span className="widget-weather-status">
                  {isLarge ? visual.label : variables.getMessage('widgets.weather.detail.subtitle') || '实时天气'}
                </span>
              ) : null}
            </div>
            <div className="widget-weather-hero">
              <div className="widget-weather-icon-shell">
                <div className="widget-weather-icon-area">
                  <Icon />
                </div>
              </div>
              <div className="widget-weather-main">
                <div className="widget-weather-temp-area">
                  <span className="widget-weather-temp">{tempText}</span>
                  {!isCompact && !isMicro ? (
                    <span className="widget-weather-condition">{visual.label}</span>
                  ) : null}
                </div>
                {isMicro ? null : isCompact ? (
                  <div className="widget-weather-condition compact">{visual.label}</div>
                ) : !isTight ? (
                  <div className="widget-weather-range">
                    <span>{variables.getMessage('widgets.weather.detail.high') || '最高'} {highText}</span>
                    <span>{variables.getMessage('widgets.weather.detail.low') || '最低'} {lowText}</span>
                  </div>
                ) : null}
              </div>
            </div>
            {!isMicro ? (
              <div className="widget-weather-bottom">
                <div className="widget-weather-extra">
                  <span className="widget-chip widget-chip-metric">
                    <MdWaterDrop />
                    <span>{humidityText}</span>
                  </span>
                  {!isTight ? (
                    <span className="widget-chip widget-chip-metric">
                      <MdSouth />
                      <span>{windText}</span>
                    </span>
                  ) : null}
                  {isLarge ? (
                    <span className="widget-chip widget-chip-quiet">
                      <MdAir />
                      <span>{windLabel || '--'}</span>
                    </span>
                  ) : null}
                </div>
                {!isCompact && state.status === 'loading' ? (
                  <span className="widget-weather-loading-hint">{variables.getMessage('widgets.weather.loading') || '更新中'}</span>
                ) : null}
              </div>
            ) : null}
            {!hasData && state.status === 'loading' ? (
              <div className="widget-weather-skeleton" aria-hidden="true" />
            ) : null}
          </>
        ) : (
          <div className="widget-weather-error">
            <MdErrorOutline />
            <span>{errorText}</span>
          </div>
        )}
        </div>
      </div>
      <WeatherDetailPanel
        open={detailOpen}
        onClose={handleCloseDetail}
        weatherState={state}
        locationMode={locationMode}
        onRefresh={() => runFetch()}
        onSelectLocation={handleSelectLocation}
        onUseCurrentLocation={handleUseCurrentLocation}
        onPinCurrentLocation={handlePinCurrentLocation}
        searchLocations={searchWeatherLocations}
      />
    </>
  );
});

WeatherWidget.displayName = 'WeatherWidget';

export { WeatherWidget as default, WeatherWidget };
