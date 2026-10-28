import { memo, useEffect, useMemo, useState } from 'react';
import { MdAutoAwesome, MdCalendarMonth, MdSchedule } from 'react-icons/md';

import variables from 'config/variables';
import { readWidgetPreset } from '../layout/storage';
import useWidgetDisplayMode from './useWidgetDisplayMode';
import { createClockFormatters, startVisibilityClock } from './clockTime';

const CLOCK_MARKS = Array.from({ length: 12 }, (_, index) => index);
const LOCALE = (variables.languagecode || 'en_GB').replace('_', '-');

const resolveTimeWidgetMode = ({ width, height }) => {
  if (width < 260 || height < 140) return 'compact';
  if (width < 520 || height < 260) return 'medium';
  return 'large';
};

const resolveDayPeriod = (hours) => {
  let period = 'evening';
  if (hours < 6) period = 'late_night';
  else if (hours < 9) period = 'early_morning';
  else if (hours < 12) period = 'morning';
  else if (hours < 14) period = 'noon';
  else if (hours < 18) period = 'afternoon';
  return variables.getMessage(`widgets.time.periods.${period}`);
};

const TimeWidget = memo(function TimeWidget({ preset: presetProp }) {
  const [now, setNow] = useState(() => new Date());
  const [widgetRef, display] = useWidgetDisplayMode(resolveTimeWidgetMode);
  const formatters = useMemo(() => createClockFormatters(LOCALE), []);
  const preset = presetProp || readWidgetPreset('time');
  const isClockVariant = preset.variant === 'clock';
  const isCompact = display.mode === 'compact';
  const isLarge = display.mode === 'large';
  const isTight = display.width < 190 || display.height < 160;
  const isMicro = display.width < 160 || display.height < 90;
  const isMicroSquare = isMicro && Math.abs(display.width - display.height) <= 24;
  const isXsRectanglePreset = preset.shape === 'rectangle' && preset.size === 'xs';
  const showSeconds = isClockVariant || (!isXsRectanglePreset && !isCompact && !isMicro);
  const interval = showSeconds ? 1000 : 60000;

  useEffect(() => startVisibilityClock({
    document, interval,
    onTick: (next) => setNow((previous) => (
      Math.floor(previous.getTime() / interval) === Math.floor(next.getTime() / interval) ? previous : next
    )),
  }), [interval]);

  const timeText = formatters.time(now);
  const seconds = now.getSeconds();
  const minutes = now.getMinutes();
  const hours = now.getHours() % 12;
  const hourAngle = hours * 30 + minutes * 0.5;
  const minuteAngle = minutes * 6 + seconds * 0.1;
  const secondAngle = seconds * 6;

  if (isClockVariant) {
    return (
      <div
        ref={widgetRef}
        className="widget widget-time widget-time-variant-clock"
      >
        <div className="widget-time-analog">
          <div className="widget-time-analog-face" aria-label={timeText}>
            {CLOCK_MARKS.map((mark) => (
              <span
                key={mark}
                className={`widget-time-analog-tick${mark % 3 === 0 ? ' major' : ''}`}
                style={{ transform: `translateX(-50%) rotate(${mark * 30}deg)` }}
                aria-hidden="true"
              />
            ))}
            <span
              className="widget-time-analog-hand hour"
              style={{ transform: `translateX(-50%) rotate(${hourAngle}deg)` }}
              aria-hidden="true"
            />
            <span
              className="widget-time-analog-hand minute"
              style={{ transform: `translateX(-50%) rotate(${minuteAngle}deg)` }}
              aria-hidden="true"
            />
            <span
              className="widget-time-analog-hand second"
              style={{ transform: `translateX(-50%) rotate(${secondAngle}deg)` }}
              aria-hidden="true"
            />
            <span className="widget-time-analog-core" aria-hidden="true" />
          </div>
        </div>
      </div>
    );
  }

  const { date: dateText, year: yearText, lunar } = formatters.calendar(now);
  const secondsText = showSeconds ? formatters.seconds(now) : '';
  const periodText = resolveDayPeriod(now.getHours());

  return (
    <div
      ref={widgetRef}
      className={`widget widget-time widget-time-${display.mode}${isTight ? ' widget-time-tight' : ''}${isMicro ? ' widget-time-micro' : ''}${isMicroSquare ? ' widget-time-micro-square' : ''}${isXsRectanglePreset ? ' widget-time-xs-rectangle' : ''}`}
    >
      <div className="widget-orb widget-time-orb" aria-hidden="true" />
      {!isXsRectanglePreset ? (
        <div className="widget-time-header">
          <span className="widget-chip widget-chip-soft">
            <MdSchedule />
            <span>{periodText}</span>
          </span>
          {!isCompact && !isMicro ? (
            <span className="widget-time-header-note">{isLarge ? variables.getMessage('widgets.time.clock_label') : variables.getMessage('widgets.time.card_label')}</span>
          ) : null}
        </div>
      ) : null}
      <div className="widget-time-main">
        <div className="widget-time-clock">{timeText}</div>
        {!isXsRectanglePreset && !isCompact && !isMicro ? (
          <div className="widget-time-seconds">{secondsText}</div>
        ) : null}
      </div>
      {!isXsRectanglePreset && !isMicro ? (
        <div className="widget-time-footer">
          <span className="widget-chip">
            <MdCalendarMonth />
            <span>{dateText}</span>
          </span>
          {!isTight && lunar ? (
            <span className="widget-chip">
              <MdAutoAwesome />
              <span>{lunar}</span>
            </span>
          ) : null}
          {isLarge ? (
            <span className="widget-chip widget-chip-quiet">{yearText}</span>
          ) : null}
        </div>
      ) : null}
    </div>
  );
});

TimeWidget.displayName = 'TimeWidget';

export { TimeWidget as default, TimeWidget };
