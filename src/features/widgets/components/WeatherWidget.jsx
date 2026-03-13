import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  MdAir,
  MdErrorOutline,
  MdLocationOn,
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

const WeatherWidget = memo(function WeatherWidget() {
  const [state, setState] = useState({
    status: 'idle',
    data: null,
    error: null,
  });
  const [detailOpen, setDetailOpen] = useState(false);
  const [manualLocation, setManualLocation] = useState(() => readManualLocation());
  const [locationMode, setLocationMode] = useState(() => readWeatherLocationMode());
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
  const windLabel = state.data?.current?.windLabel;
  const tempText = Number.isFinite(temperature) ? `${Math.round(temperature)}°` : '--';
  const humidityText = Number.isFinite(humidity)
    ? `${Math.round(humidity)}%`
    : '--';
  const windText = windLabel || '--';
  const hasData = Boolean(state.data?.current);
  const showError = state.status === 'error' && !hasData;
  const errorText = variables.getMessage('widgets.weather.error') || '不可用';

  const handleOpenDetail = useCallback((event) => {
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
      <button
        type="button"
        className={`widget widget-weather ${state.status}`}
        onClick={handleOpenDetail}
      >
        <div className="widget-weather-content">
        {!showError ? (
          <>
            <div className="widget-weather-top">
              <div className="widget-weather-icon-area">
                <Icon />
                </div>
                <div className="widget-weather-temp-area">
                  <span className="widget-weather-temp">{tempText}</span>
                </div>
              </div>
              <div className="widget-weather-bottom">
                <div className="widget-weather-condition">{visual.label}</div>
                <div className="widget-weather-extra">
                  <span className="widget-weather-meta">
                    <MdLocationOn />
                    {locationLabel.primary || variables.getMessage('widgets.weather.locationing') || '定位中'}
                  </span>
                  <span className="widget-weather-meta">
                    <MdAir />
                    {windText}
                  </span>
                  <span className="widget-weather-meta">
                    <MdWaterDrop />
                    {humidityText}
                  </span>
                </div>
              </div>
            </>
          ) : (
            <div className="widget-weather-error">
              <MdErrorOutline />
              <span>{errorText}</span>
            </div>
          )}
        </div>
      </button>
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
