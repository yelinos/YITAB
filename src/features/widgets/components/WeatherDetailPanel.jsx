import { TextField } from 'components/Elements/TextField';
import { Button } from 'components/Elements/Button';
import { memo, useEffect, useMemo, useState } from 'react';
import Dialog from 'components/Elements/Dialog';
import { Surface } from 'components/Elements/Surface';
import {
  MdAir,
  MdClose,
  MdDeviceThermostat,
  MdMyLocation,
  MdRefresh,
  MdSearch,
  MdWaterDrop,
  MdWbSunny,
} from 'react-icons/md';

import variables from 'config/variables';
import { buildLocationLabel } from '../api/weatherService';
import {
  WEATHER_LOCATION_MODE_AUTO,
  WEATHER_LOCATION_MODE_MANUAL,
} from '../api/weatherLocationPreference';
import { getWeatherVisual } from '../api/weatherVisuals';
import { formatWeatherNumber as toFixedNumber } from '../api/weatherNumbers';
import '../weatherDetail.scss';

const resolveLocale = () => {
  const code = variables.languagecode || 'zh_CN';
  return code.replace('_', '-');
};

const splitDateTime = (value) => {
  const raw = typeof value === 'string' ? value : '';
  if (!raw) return { date: '', time: '' };
  const [datePart, timePart] = raw.split('T');
  return { date: datePart || '', time: (timePart || '').slice(0, 5) };
};

const formatTime = (value) => {
  const { time } = splitDateTime(value);
  return time || '';
};

const formatDay = (value) => {
  const { date } = splitDateTime(value);
  if (!date) return '';
  const dateValue = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(dateValue.getTime())) return '';
  return dateValue.toLocaleDateString(resolveLocale(), { weekday: 'short', timeZone: 'UTC' });
};

const formatDate = (value) => {
  const { date } = splitDateTime(value);
  if (!date) return '';
  const dateValue = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(dateValue.getTime())) return '';
  return dateValue.toLocaleDateString(resolveLocale(), { month: 'numeric', day: 'numeric', timeZone: 'UTC' });
};

const isSameLocation = (a, b) => {
  if (!a || !b) return false;
  const latDiff = Math.abs(a.latitude - b.latitude);
  const lonDiff = Math.abs(a.longitude - b.longitude);
  return latDiff < 0.05 && lonDiff < 0.05;
};

const WeatherDetailPanel = memo(function WeatherDetailPanel({
  open,
  onClose,
  weatherState,
  locationMode,
  onRefresh,
  onSelectLocation,
  onUseCurrentLocation,
  onPinCurrentLocation,
  searchLocations,
}) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [searchStatus, setSearchStatus] = useState('idle');

  const data = weatherState?.data;
  const locationLabel = useMemo(() => buildLocationLabel(data?.location), [data?.location]);
  const current = data?.current;
  const daily = data?.daily || [];
  const hourly = data?.hourly || [];
  const today = daily[0];

  const sourceLabel = data?.source === 'cma'
    ? variables.getMessage('widgets.weather.source_cma')
    : variables.getMessage('widgets.weather.source_openmeteo');
  const isManualMode = locationMode === WEATHER_LOCATION_MODE_MANUAL;
  const modeLabel = isManualMode
    ? variables.getMessage('widgets.weather.detail.mode_manual')
    : variables.getMessage('widgets.weather.detail.mode_auto');

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setResults([]);
    setSearchStatus('idle');
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    const keyword = query.trim();
    if (!keyword) {
      setResults([]);
      setSearchStatus('idle');
      return undefined;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        setSearchStatus('loading');
        const nextResults = await searchLocations({ query: keyword, signal: controller.signal });
        if (!controller.signal.aborted) {
          setResults(nextResults);
          setSearchStatus('ready');
        }
      } catch {
        if (!controller.signal.aborted) {
          setSearchStatus('error');
        }
      }
    }, 320);

    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [open, query, searchLocations]);

  if (!open) return null;

  const visual = getWeatherVisual(current?.conditionText, current?.weatherCode);
  const VisualIcon = visual.Icon;
  const hasData = Boolean(current);
  const isLoading = weatherState?.status === 'loading' && !hasData;
  const isError = weatherState?.status === 'error';
  const errorText = variables.getMessage('widgets.weather.detail.error') || '天气数据不可用';
  const loadingText = variables.getMessage('widgets.weather.locationing') || '定位中';
  const emptyText = isLoading ? loadingText : errorText;

  return (
    <Dialog
      appearance="contextual"
      isOpen={open}
      onRequestClose={onClose}
      className="weather-detail-panel ui-surface"
      overlayClassName="weather-detail-overlay"
      data={{ 'ui-surface': 'panel' }}
      aria={{ labelledby: 'weather-detail-title' }}
    >
        <Button variant="icon"
          type="button"
          className="weather-detail-close weather-detail-close-top"
          aria-label={variables.getMessage('widgets.weather.detail.close') || '关闭'}
          onClick={onClose}
        >
          <MdClose />
        </Button>
        <header className="weather-detail-header">
          <div className="weather-detail-header-info">
            <div className="weather-detail-header-topline">
              <span className={`weather-detail-mode-badge ${isManualMode ? 'manual' : 'auto'}`}>
                {modeLabel}
              </span>
              <span className="weather-detail-source-inline">{sourceLabel || 'Open-Meteo'}</span>
            </div>
            <div id="weather-detail-title" className="weather-detail-location-primary">
              {locationLabel.primary || variables.getMessage('widgets.weather.locationing') || '定位中'}
            </div>
            <div className="weather-detail-location-secondary">
              {locationLabel.secondary || variables.getMessage('widgets.weather.detail.subtitle') || '实时天气'}
            </div>
          </div>
          <div className="weather-detail-header-actions">
            <Button variant="secondary"
              type="button"
              className="weather-detail-action"
              onClick={() => onRefresh?.()}
            >
              <MdRefresh />
              <span>{variables.getMessage('widgets.weather.detail.refresh') || '刷新'}</span>
            </Button>
            <Button variant="option" active={locationMode === WEATHER_LOCATION_MODE_AUTO}
              type="button"
              className={`weather-detail-action ${locationMode === WEATHER_LOCATION_MODE_AUTO ? 'active' : ''}`}
              onClick={onUseCurrentLocation}
            >
              <MdMyLocation />
              <span>{variables.getMessage('widgets.weather.detail.mode_auto') || '自动定位'}</span>
            </Button>
            <Button variant="option" active={isManualMode}
              type="button"
              className={`weather-detail-action ${isManualMode ? 'active' : ''}`}
              onClick={() => onPinCurrentLocation?.()}
            >
              <MdSearch />
              <span>{variables.getMessage('widgets.weather.detail.mode_manual') || '固定城市'}</span>
            </Button>
          </div>
        </header>
        <div className="weather-detail-body">
          <div className="weather-detail-source">
            <span>
              {isManualMode
                ? variables.getMessage('widgets.weather.detail.mode_manual_hint') || '当前固定城市，不会随定位自动变化'
                : variables.getMessage('widgets.weather.detail.mode_auto_hint') || '当前使用自动定位'
              }
            </span>
            {isLoading ? <span>{loadingText}</span> : null}
          </div>

          {(!data || isError) && !current ? (
            <Surface className="weather-detail-empty">
              <span>{emptyText}</span>
            </Surface>
          ) : (
            <>
              <section className="weather-detail-hero">
                <Surface className="weather-detail-now">
                  <div className="weather-detail-now-icon">
                    <VisualIcon />
                  </div>
                  <div className="weather-detail-now-info">
                    <div className="weather-detail-now-temp">
                      {toFixedNumber(current?.temperature)}°
                    </div>
                    <div className="weather-detail-now-condition">{visual.label}</div>
                    <div className="weather-detail-now-range">
                      <span>
                        {variables.getMessage('widgets.weather.detail.high') || '最高'} {toFixedNumber(today?.tempMax)}°
                      </span>
                      <span>
                        {variables.getMessage('widgets.weather.detail.low') || '最低'} {toFixedNumber(today?.tempMin)}°
                      </span>
                    </div>
                  </div>
                </Surface>
                <div className="weather-detail-meta-grid">
                  <Surface className="weather-detail-meta-card">
                    <MdDeviceThermostat />
                    <div>
                      <span>{variables.getMessage('widgets.weather.detail.feels_like') || '体感'}</span>
                      <strong>{toFixedNumber(current?.feelsLike)}°</strong>
                    </div>
                  </Surface>
                  <Surface className="weather-detail-meta-card">
                    <MdWaterDrop />
                    <div>
                      <span>{variables.getMessage('widgets.weather.detail.humidity') || '湿度'}</span>
                      <strong>{toFixedNumber(current?.humidity)}%</strong>
                    </div>
                  </Surface>
                  <Surface className="weather-detail-meta-card">
                    <MdAir />
                    <div>
                      <span>{variables.getMessage('widgets.weather.detail.wind') || '风速'}</span>
                      <strong>{current?.windLabel || '--'}</strong>
                    </div>
                  </Surface>
                  <Surface className="weather-detail-meta-card">
                    <MdWaterDrop />
                    <div>
                      <span>{variables.getMessage('widgets.weather.detail.precip') || '降水概率'}</span>
                      <strong>{toFixedNumber(today?.precipitationProbability)}%</strong>
                    </div>
                  </Surface>
                  <Surface className="weather-detail-meta-card">
                    <MdWbSunny />
                    <div>
                      <span>{variables.getMessage('widgets.weather.detail.sunrise') || '日出'}</span>
                      <strong>{formatTime(today?.sunrise) || '--'}</strong>
                    </div>
                  </Surface>
                  <Surface className="weather-detail-meta-card">
                    <MdWbSunny />
                    <div>
                      <span>{variables.getMessage('widgets.weather.detail.sunset') || '日落'}</span>
                      <strong>{formatTime(today?.sunset) || '--'}</strong>
                    </div>
                  </Surface>
                </div>
              </section>

              <section className="weather-detail-section">
                <h3>{variables.getMessage('widgets.weather.detail.hourly') || '逐小时'}</h3>
                <div className="weather-detail-hourly">
                  {hourly.map((item) => {
                    const hourVisual = getWeatherVisual(item.conditionText, item.weatherCode);
                    const HourIcon = hourVisual.Icon;
                    return (
                      <Surface className="weather-detail-hour" key={item.time}>
                        <span>{formatTime(item.time)}</span>
                        <HourIcon />
                        <strong>{toFixedNumber(item.temperature)}°</strong>
                        <em>{toFixedNumber(item.precipitationProbability)}%</em>
                      </Surface>
                    );
                  })}
                </div>
              </section>

              <section className="weather-detail-section">
                <h3>{variables.getMessage('widgets.weather.detail.daily') || '未来 5 天'}</h3>
                <div className="weather-detail-daily">
                  {daily.map((item) => {
                    const dayVisual = getWeatherVisual(item.conditionText, item.weatherCode);
                    const DayIcon = dayVisual.Icon;
                    return (
                      <Surface className="weather-detail-day" key={item.date}>
                        <div className="weather-detail-day-left">
                          <span className="weather-detail-day-label">{formatDay(item.date)}</span>
                          <span className="weather-detail-day-date">{formatDate(item.date)}</span>
                        </div>
                        <div className="weather-detail-day-mid">
                          <DayIcon />
                          <span>{dayVisual.label}</span>
                        </div>
                        <div className="weather-detail-day-range">
                          <span>{toFixedNumber(item.tempMax)}°</span>
                          <span>{toFixedNumber(item.tempMin)}°</span>
                        </div>
                      </Surface>
                    );
                  })}
                </div>
              </section>
            </>
          )}

          <Surface as="section" className="weather-detail-section weather-detail-search">
            <h3>{variables.getMessage('widgets.weather.detail.switch_city') || '切换城市'}</h3>
            <p className="weather-detail-search-tip">
              {variables.getMessage('widgets.weather.detail.switch_city_tip') || '选择城市后将固定为该城市，直到你切回自动定位。'}
            </p>
            <div className="weather-detail-search-bar">
              <MdSearch />
              <TextField
                aria-label={variables.getMessage('widgets.weather.detail.switch_city')}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={variables.getMessage('widgets.weather.detail.search_placeholder') || '输入城市或区县'}
              />
            </div>
            <div className="weather-detail-search-results">
              {searchStatus === 'loading' ? (
                <span>{variables.getMessage('widgets.weather.detail.searching') || '搜索中...'}</span>
              ) : null}
              {searchStatus === 'ready' && results.length === 0 ? (
                <span>{variables.getMessage('widgets.weather.detail.search_empty') || '暂无结果'}</span>
              ) : null}
              {results.map((result) => {
                const label = buildLocationLabel(result);
                const active = isSameLocation(result, data?.location);
                return (
                  <Button variant="optionCard" active={active}
                    type="button"
                    key={`${result.latitude}-${result.longitude}-${label.primary}`}
                    className={`weather-detail-result${active ? ' active' : ''}`}
                    onClick={() => onSelectLocation?.(result)}
                  >
                    <div>
                      <strong>{label.primary || label.city || label.district}</strong>
                      <span>{label.secondary}</span>
                    </div>
                    {active ? <em>{variables.getMessage('widgets.weather.detail.current') || '当前'}</em> : null}
                  </Button>
                );
              })}
            </div>
          </Surface>
        </div>
    </Dialog>
  );
});

WeatherDetailPanel.displayName = 'WeatherDetailPanel';

export { WeatherDetailPanel as default, WeatherDetailPanel };
