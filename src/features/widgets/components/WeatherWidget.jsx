import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  MdAir,
  MdErrorOutline,
  MdLocationOn,
  MdWaterDrop,
} from 'react-icons/md';

import variables from 'config/variables';
import { local as localStorage, session as sessionStorage } from 'utils/storage';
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
  if (!sessionStorage.isAvailable()) return null;
  const existing = sessionStorage.get(WEATHER_SESSION_KEY);
  if (existing) {
    cachedSessionId = existing;
    return existing;
  }
  const next = `${Date.now()}_${Math.random().toString(16).slice(2)}`;
  sessionStorage.set(WEATHER_SESSION_KEY, next);
  cachedSessionId = next;
  return next;
};

const readWeatherCache = async () => {
  if (!localStorage.isAvailable()) return null;
  const sessionId = await resolveWeatherSessionId();
  const cached = localStorage.getObject(WEATHER_CACHE_KEY, null);
  if (
    !cached
    || !sessionId
    || cached.sessionId !== sessionId
    || cached.languageCode !== variables.languagecode
  ) {
    localStorage.remove(WEATHER_CACHE_KEY);
    return null;
  }
  return cached.data || null;
};

const writeWeatherCache = async (data) => {
  if (!localStorage.isAvailable()) return;
  const sessionId = await resolveWeatherSessionId();
  if (!sessionId) return;
  localStorage.setObject(WEATHER_CACHE_KEY, {
    sessionId,
    languageCode: variables.languagecode,
    data,
  });
};

const clearWeatherCache = () => {
  if (!localStorage.isAvailable()) return;
  localStorage.remove(WEATHER_CACHE_KEY);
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
  const mountedRef = useRef(false);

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
      if (controller.signal.aborted || !mountedRef.current) return;
      await writeWeatherCache(result);
      setState({ status: 'ready', data: result, error: null });
    } catch (err) {
      if (controller.signal.aborted || !mountedRef.current) return;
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

  const runFetchRef = useRef(runFetch);
  useEffect(() => {
    runFetchRef.current = runFetch;
  }, [runFetch]);

  useEffect(() => {
    mountedRef.current = true;
    const loadCache = async () => {
      const cached = await readWeatherCache();
      if (!mountedRef.current) return;
      if (cached) {
        setState({ status: 'ready', data: cached, error: null });
        return;
      }
      runFetchRef.current();
    };
    loadCache();
    return () => {
      mountedRef.current = false;
      if (abortRef.current) abortRef.current.abort();
    };
  }, []);

  const weatherData = state.data;
  const currentWeather = weatherData?.current;
  const locationLabel = useMemo(
    () => buildLocationLabel(weatherData?.location),
    [weatherData?.location],
  );
  const visual = useMemo(
    () => getWeatherVisual(
      currentWeather?.conditionText,
      currentWeather?.weatherCode,
    ),
    [currentWeather],
  );
  const Icon = visual.Icon;
  const temperature = currentWeather?.temperature;
  const humidity = currentWeather?.humidity;
  const windSpeed = currentWeather?.windSpeed;
  const windLabel = currentWeather?.windLabel;
  const highTemp = weatherData?.daily?.[0]?.tempMax;
  const lowTemp = weatherData?.daily?.[0]?.tempMin;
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
        style={{
          '--w-accent': visual.accent,
          '--w-glow': visual.glow,
          '--w-grad-start': visual.gradStart,
          '--w-grad-end': visual.gradEnd,
        }}
        role="button"
        tabIndex={0}
        aria-label={variables.getMessage('widgets.weather.open_detail')}
        onClick={handleOpenDetail}
        onKeyDown={handleWidgetKeyDown}
      >
        {/* Decorative large background icon */}
        <div className="widget-weather-bg-icon" aria-hidden="true">
          <Icon />
        </div>

        {/* Ambient glow */}
        <div className="widget-weather-glow" aria-hidden="true" />

        <div className="widget-weather-body">
          {!showError ? (
            <>
              {/* Location */}
              <div className="widget-weather-loc">
                <MdLocationOn className="widget-weather-loc-pin" />
                <span className="widget-weather-loc-name">{locationPrimary}</span>
                {!isCompact && locationSecondary ? (
                  <span className="widget-weather-loc-sub">{locationSecondary}</span>
                ) : null}
              </div>

              {/* Hero: Temperature + Icon */}
              <div className="widget-weather-hero">
                <div className="widget-weather-temp-block">
                  <span className="widget-weather-temp">{tempText}</span>
                  {!isMicro ? (
                    <span className="widget-weather-cond">{visual.label}</span>
                  ) : null}
                  {!isCompact && !isMicro && !isTight ? (
                    <span className="widget-weather-range">
                      {highText} / {lowText}
                    </span>
                  ) : null}
                </div>
                <div className="widget-weather-icon">
                  <Icon />
                </div>
              </div>

              {/* Detail bar */}
              {!isMicro ? (
                <div className="widget-weather-bar">
                  <div className="widget-weather-bar-item">
                    <MdWaterDrop />
                    <span>{humidityText}</span>
                  </div>
                  {!isTight ? (
                    <>
                      <div className="widget-weather-bar-dot" />
                      <div className="widget-weather-bar-item">
                        <MdAir />
                        <span>{windText}</span>
                      </div>
                    </>
                  ) : null}
                  {isLarge && windLabel ? (
                    <>
                      <div className="widget-weather-bar-dot" />
                      <div className="widget-weather-bar-item widget-weather-bar-muted">
                        <span>{windLabel}</span>
                      </div>
                    </>
                  ) : null}
                </div>
              ) : null}

              {/* Loading states */}
              {!hasData && state.status === 'loading' ? (
                <div className="widget-weather-skeleton" aria-hidden="true" />
              ) : null}
              {!isCompact && state.status === 'loading' && hasData ? (
                <span className="widget-weather-updating">{variables.getMessage('widgets.weather.loading') || '更新中'}</span>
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
