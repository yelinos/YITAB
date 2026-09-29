import { useCallback, useState } from 'react';

import variables from 'config/variables';

import { Row, Content, Action } from 'components/Layout/Settings';
import { Slider, Switch } from 'components/Form/Settings';
import { Button } from 'components/Elements';
import EventBus from 'utils/eventbus';
import { EVENT, REFRESH_CATEGORY } from 'config/events';
import { local as localStorage } from 'utils/storage';
import {
  TIME_WIDGET_VARIANTS,
  clearWidgetLayoutRect,
  readWidgetPreset,
  writeWidgetPreset,
} from '../layout/storage';

const WIDGETS_SETTINGS = 'widgets.settings';
const WIDGET_SHAPES = ['square', 'rectangle'];
const WIDGET_SIZES = ['xs', 's', 'm', 'l', 'xl'];

const startWidgetsEdit = () => {
  localStorage.set('desktopWidgetsEditing', 'true');
  EventBus.emitBuffered(EVENT.REFRESH, REFRESH_CATEGORY.WIDGETS);
  EventBus.emit(EVENT.DESKTOP_WIDGETS_EDIT);
};

const resetWidgetsLayout = () => {
  localStorage.remove('desktopWidgetsLayout');
  EventBus.emitBuffered(EVENT.REFRESH, REFRESH_CATEGORY.WIDGETS);
};

const DesktopWidgetsOptions = ({ final = true }) => {
  const [presets, setPresets] = useState(() => ({
    time: readWidgetPreset('time'),
    weather: readWidgetPreset('weather'),
  }));

  const handleShapeChange = useCallback((type, shape) => {
    writeWidgetPreset(type, { shape });
    clearWidgetLayoutRect(type);
    setPresets((prev) => ({ ...prev, [type]: { ...prev[type], shape } }));
    EventBus.emitBuffered(EVENT.REFRESH, REFRESH_CATEGORY.WIDGETS);
  }, []);

  const handleSizeChange = useCallback((type, size) => {
    writeWidgetPreset(type, { size });
    clearWidgetLayoutRect(type);
    setPresets((prev) => ({ ...prev, [type]: { ...prev[type], size } }));
    EventBus.emitBuffered(EVENT.REFRESH, REFRESH_CATEGORY.WIDGETS);
  }, []);

  const handleTimeVariantChange = useCallback((variant) => {
    writeWidgetPreset('time', { variant });
    clearWidgetLayoutRect('time');
    setPresets((prev) => ({ ...prev, time: { ...prev.time, variant } }));
    EventBus.emitBuffered(EVENT.REFRESH, REFRESH_CATEGORY.WIDGETS);
  }, []);

  const renderShapeButtons = useCallback((type) => {
    const selected = presets[type]?.shape;
    return (
      <div className={`widget-shape-picker widget-shape-picker-${type}`}>
        {WIDGET_SHAPES.map((shape) => (
          <button
            key={shape}
            type="button"
            className={`widget-shape-card widget-shape-${shape}${selected === shape ? ' active' : ''}`}
            aria-label={variables.getMessage(`${WIDGETS_SETTINGS}.shape_${shape}`) || shape}
            onClick={() => handleShapeChange(type, shape)}
          >
            <span className={`widget-shape-preview widget-shape-preview-${type} widget-shape-preview-${shape}`} aria-hidden="true">
              <span className="widget-shape-pill" />
              <span className="widget-shape-main">
                {type === 'time' ? (
                  <>
                    <span className="widget-shape-time-digits" />
                    {shape === 'rectangle' ? <span className="widget-shape-time-side" /> : null}
                  </>
                ) : (
                  <>
                    <span className="widget-shape-weather-icon" />
                    <span className="widget-shape-weather-info">
                      <span className="widget-shape-weather-temp" />
                      {shape === 'rectangle' ? <span className="widget-shape-weather-line" /> : null}
                    </span>
                  </>
                )}
              </span>
              <span className="widget-shape-footer">
                <span className="widget-shape-chip" />
                {shape === 'rectangle' ? <span className="widget-shape-chip wide" /> : null}
              </span>
            </span>
          </button>
        ))}
      </div>
    );
  }, [handleShapeChange, presets]);

  const renderSizeButtons = useCallback((type) => {
    const selected = presets[type]?.size;
    return (
      <div className="widget-size-picker">
        {WIDGET_SIZES.map((size) => (
          <button
            key={size}
            type="button"
            className={`widget-size-chip${selected === size ? ' active' : ''}`}
            onClick={() => handleSizeChange(type, size)}
          >
            {variables.getMessage(`${WIDGETS_SETTINGS}.size_${size}`) || size.toUpperCase()}
          </button>
        ))}
      </div>
    );
  }, [handleSizeChange, presets]);

  const renderTimeVariantButtons = useCallback(() => {
    const selected = presets.time?.variant || 'card';
    return (
      <div className="widget-size-picker">
        {TIME_WIDGET_VARIANTS.map((variant) => (
          <button
            key={variant}
            type="button"
            className={`widget-size-chip${selected === variant ? ' active' : ''}`}
            onClick={() => handleTimeVariantChange(variant)}
          >
            {variables.getMessage(`${WIDGETS_SETTINGS}.variant_${variant}`) || variant}
          </button>
        ))}
      </div>
    );
  }, [handleTimeVariantChange, presets.time?.variant]);

  return (
    <>
      <Row>
        <Content
          title={variables.getMessage(`${WIDGETS_SETTINGS}.time_title`) || '时间小组件'}
          subtitle={
            variables.getMessage(`${WIDGETS_SETTINGS}.time_subtitle`) ||
            '在桌面显示时间与日期'
          }
        />
        <Action>
          <div className="widget-settings-stack">
            <Switch name="desktopWidgetTime" category="widgets" defaultValue={false} />
            {renderTimeVariantButtons()}
            {presets.time?.variant !== 'clock' ? renderShapeButtons('time') : null}
            {renderSizeButtons('time')}
            <Slider
              name="desktopWidgetTimeOpacity"
              title={variables.getMessage(`${WIDGETS_SETTINGS}.opacity`) || '透明度'}
              min="20"
              max="100"
              step="5"
              default="100"
              display="%"
              category="widgets"
              compact
              liveUpdate
            />
          </div>
        </Action>
      </Row>

      <Row>
        <Content
          title={variables.getMessage(`${WIDGETS_SETTINGS}.weather_title`) || '天气小组件'}
          subtitle={
            variables.getMessage(`${WIDGETS_SETTINGS}.weather_subtitle`) ||
            '显示当前位置天气与概览信息'
          }
        />
        <Action>
          <div className="widget-settings-stack">
            <Switch name="desktopWidgetWeather" category="widgets" defaultValue={false} />
            {renderShapeButtons('weather')}
            {renderSizeButtons('weather')}
            <Slider
              name="desktopWidgetWeatherOpacity"
              title={variables.getMessage(`${WIDGETS_SETTINGS}.opacity`) || '透明度'}
              min="20"
              max="100"
              step="5"
              default="100"
              display="%"
              category="widgets"
              compact
              liveUpdate
            />
          </div>
        </Action>
      </Row>

      <Row final={final}>
        <Content
          title={variables.getMessage(`${WIDGETS_SETTINGS}.layout_title`) || '摆放小组件'}
          subtitle={
            variables.getMessage(`${WIDGETS_SETTINGS}.layout_subtitle`) ||
            '拖拽移动小组件；尺寸通过预设切换，小组件不会与搜索栏重叠，放入图标区域时图标会自动避让'
          }
        />
        <Action>
          <Button
            type="settings"
            label={variables.getMessage(`${WIDGETS_SETTINGS}.layout_edit`) || '编辑'}
            onClick={startWidgetsEdit}
          />
          <Button
            type="secondary"
            label={variables.getMessage(`${WIDGETS_SETTINGS}.layout_reset`) || '重置'}
            onClick={resetWidgetsLayout}
          />
        </Action>
      </Row>
    </>
  );
};

export { DesktopWidgetsOptions as default, DesktopWidgetsOptions };
