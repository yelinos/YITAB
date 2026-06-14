import variables from 'config/variables';
import { memo, useState, useCallback, useEffect, useRef } from 'react';
import { toast } from 'react-toastify';
import { Slider } from '@mui/material';
import { MdRefresh } from 'react-icons/md';

import EventBus from 'utils/eventbus';
import { showReminderIfMissing } from 'utils/reminder';
import { local as localStorage } from 'utils/storage';

const SliderComponent = memo((props) => {
  const initialValueRef = useRef({ initialized: false, value: null });
  if (!initialValueRef.current.initialized) {
    const storedValue = localStorage.get(props.name);
    initialValueRef.current.value = storedValue !== null ? storedValue : props.default;
    initialValueRef.current.initialized = true;
  }
  const [value, setValue] = useState(initialValueRef.current.value);
  const isDisabled = Boolean(props.disabled);
  const [isPeeking, setIsPeeking] = useState(false);
  const isCompact = Boolean(props.compact);
  const isSelectable = Boolean(props.selectable) && typeof props.onSelectToggle === 'function';
  const isSelected = Boolean(props.selected);
  const lastEmitRef = useRef(0);
  const emitTimerRef = useRef(null);
  const pendingValueRef = useRef(value);
  const scaleRafRef = useRef(null);
  const pendingScaleRef = useRef(null);
  const initialNumeric = Number(initialValueRef.current.value);
  const lastEmittedRef = useRef(Number.isFinite(initialNumeric) ? initialNumeric : null);
  const THROTTLE_MS = 80;

  const applyLiveScale = useCallback((nextValue, immediate = false) => {
    if (typeof document === 'undefined') {
      return;
    }

    const isScaleSlider = props.name === 'settingsScale' || props.name === 'screenScale';
    if (!isScaleSlider) {
      return;
    }

    const scaled = Number(nextValue);
    if (!Number.isFinite(scaled)) {
      return;
    }

    const setScaleVar = (value) => {
      const cssValue = `${value / 100}`;
      if (props.name === 'settingsScale') {
        document.documentElement.style.setProperty('--settings-scale', cssValue);
      } else {
        document.documentElement.style.setProperty('--screen-scale', cssValue);
      }
    };

    if (immediate || typeof requestAnimationFrame !== 'function') {
      if (scaleRafRef.current) {
        cancelAnimationFrame(scaleRafRef.current);
        scaleRafRef.current = null;
      }
      pendingScaleRef.current = null;
      setScaleVar(scaled);
      return;
    }

    pendingScaleRef.current = scaled;
    if (scaleRafRef.current) {
      return;
    }

    scaleRafRef.current = requestAnimationFrame(() => {
      scaleRafRef.current = null;
      if (pendingScaleRef.current == null) {
        return;
      }
      setScaleVar(pendingScaleRef.current);
      pendingScaleRef.current = null;
    });
  }, [props.name]);

  const clampValue = useCallback((rawValue) => {
    const minValue = Number(props.min);
    const maxValue = Number(props.max);
    let nextValue = Number(rawValue);
    if (!Number.isFinite(nextValue)) {
      nextValue = 0;
    }
    if (Number.isFinite(minValue)) {
      nextValue = Math.max(minValue, nextValue);
    }
    if (Number.isFinite(maxValue)) {
      nextValue = Math.min(maxValue, nextValue);
    }
    return nextValue;
  }, [props.max, props.min]);

  const emitValue = useCallback((nextValue) => {
    const numericValue = Number(nextValue);
    if (Number.isFinite(numericValue) && lastEmittedRef.current === numericValue) {
      return;
    }
    if (Number.isFinite(numericValue)) {
      lastEmittedRef.current = numericValue;
    }
    localStorage.set(props.name, nextValue);
    if (showReminderIfMissing(props.element)) {
      return;
    }
    EventBus.emitBuffered('refresh', props.category);
  }, [props.category, props.element, props.name]);

  const applyValue = useCallback((rawValue, commit) => {
    const nextValue = clampValue(rawValue);
    setValue(nextValue);
    applyLiveScale(nextValue, commit);

    if (!commit) {
      return;
    }

    emitValue(nextValue);
  }, [applyLiveScale, clampValue, emitValue]);

  const scheduleEmit = useCallback((nextValue) => {
    pendingValueRef.current = nextValue;

    if (props.liveUpdate) {
      const now = Date.now();
      const elapsed = now - lastEmitRef.current;

      if (elapsed >= THROTTLE_MS) {
        lastEmitRef.current = now;
        emitValue(nextValue);
        return;
      }

      if (emitTimerRef.current) {
        return;
      }

      emitTimerRef.current = setTimeout(() => {
        emitTimerRef.current = null;
        lastEmitRef.current = Date.now();
        emitValue(pendingValueRef.current);
      }, THROTTLE_MS - elapsed);
      return;
    }

    const now = Date.now();
    const elapsed = now - lastEmitRef.current;

    if (elapsed >= THROTTLE_MS) {
      lastEmitRef.current = now;
      emitValue(nextValue);
      return;
    }

    if (emitTimerRef.current) {
      return;
    }

    emitTimerRef.current = setTimeout(() => {
      emitTimerRef.current = null;
      lastEmitRef.current = Date.now();
      emitValue(pendingValueRef.current);
    }, THROTTLE_MS - elapsed);
  }, [emitValue, props.liveUpdate]);

  const handleChange = useCallback((event, newValue) => {
    const rawValue = typeof newValue === 'number' ? newValue : event?.target?.value;
    const nextValue = clampValue(rawValue);
    setValue(nextValue);
    applyLiveScale(nextValue);
    scheduleEmit(nextValue);
  }, [applyLiveScale, clampValue, scheduleEmit]);

  const handleChangeCommitted = useCallback((event, newValue) => {
    const rawValue = typeof newValue === 'number' ? newValue : event?.target?.value;
    const nextValue = clampValue(rawValue);
    setValue(nextValue);
    applyLiveScale(nextValue, true);
    if (emitTimerRef.current) {
      clearTimeout(emitTimerRef.current);
      emitTimerRef.current = null;
    }
    lastEmitRef.current = Date.now();
    emitValue(nextValue);
    if (props.autoHideSettings) {
      setIsPeeking(false);
      EventBus.emit('settings-peek', false);
    }
  }, [applyLiveScale, clampValue, emitValue, props.autoHideSettings]);

  const resetItem = useCallback(() => {
    applyValue(props.default || '', true);
    toast(variables.getMessage('toasts.reset'));
  }, [applyValue, props.default]);

  useEffect(() => () => {
    if (emitTimerRef.current) {
      clearTimeout(emitTimerRef.current);
    }
    if (scaleRafRef.current) {
      cancelAnimationFrame(scaleRafRef.current);
    }
    if (props.autoHideSettings) {
      setIsPeeking(false);
      EventBus.emit('settings-peek', false);
    }
  }, [props.autoHideSettings]);

  const formatValue = useCallback(
    (rawValue) => `${rawValue}${props.display || ''}`,
    [props.display],
  );

  const valueLabelDisplay = props.valueLabelDisplay || 'off';
  const startSettingsPeek = useCallback(() => {
    if (!props.autoHideSettings || isDisabled) {
      return;
    }
    setIsPeeking(true);
    EventBus.emit('settings-peek', true);
  }, [isDisabled, props.autoHideSettings]);

  const stopSettingsPeek = useCallback(() => {
    if (!props.autoHideSettings || isDisabled) {
      return;
    }
    setIsPeeking(false);
    EventBus.emit('settings-peek', false);
  }, [isDisabled, props.autoHideSettings]);

  const selectLabel = isSelected
    ? props.selectedLabel || 'Selected'
    : props.selectLabel || 'Select';
  const sliderClassName = [
    'settings-slider',
    isSelectable && isSelected ? 'is-selected' : '',
    isDisabled ? 'is-disabled' : '',
    isPeeking ? 'is-peeking' : '',
    isCompact ? 'is-compact' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={sliderClassName}>
      <div className="settings-slider-head">
        {!props.noTitle && <span className="settings-slider-title">{props.title}</span>}
        <div className="settings-slider-meta">
          {props.actions}
          {isSelectable && (
            <button
              type="button"
              className={`settings-slider-select ${isSelected ? 'is-active' : ''}`}
              onClick={props.onSelectToggle}
              aria-pressed={isSelected}
            >
              {selectLabel}
            </button>
          )}
          <span className="settings-slider-value">{formatValue(Number(value))}</span>
          <button
            type="button"
            className="settings-slider-reset"
            onClick={resetItem}
            disabled={isDisabled}
          >
            <MdRefresh />
            {variables.getMessage('modals.main.settings.buttons.reset')}
          </button>
        </div>
      </div>
      <Slider
        className="settings-slider-control"
        value={Number(value)}
        onChange={handleChange}
        onChangeCommitted={handleChangeCommitted}
        valueLabelDisplay={valueLabelDisplay}
        valueLabelFormat={valueLabelDisplay === 'off' ? undefined : formatValue}
        default={Number(props.default)}
        min={Number(props.min)}
        max={Number(props.max)}
        step={Number(props.step) || 1}
        getAriaValueText={formatValue}
        marks={props.marks || []}
        disabled={isDisabled}
        onPointerDown={startSettingsPeek}
        onPointerUp={stopSettingsPeek}
        onPointerCancel={stopSettingsPeek}
        onMouseDown={startSettingsPeek}
        onMouseUp={stopSettingsPeek}
        onTouchStart={startSettingsPeek}
        onTouchEnd={stopSettingsPeek}
      />
    </div>
  );
});

SliderComponent.displayName = 'SliderComponent';

export { SliderComponent as default, SliderComponent as Slider };
