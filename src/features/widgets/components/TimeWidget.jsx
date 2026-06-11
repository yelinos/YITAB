import { memo, useEffect, useMemo, useState } from 'react';
import { MdAutoAwesome, MdCalendarMonth, MdSchedule } from 'react-icons/md';

import variables from 'config/variables';
import { readWidgetPreset } from '../layout/storage';
import useWidgetDisplayMode from './useWidgetDisplayMode';

const CLOCK_MARKS = Array.from({ length: 12 }, (_, index) => index);

// Lunar calendar data (1900-2100)
const LUNAR_INFO = [
  0x04bd8, 0x04ae0, 0x0a570, 0x054d5, 0x0d260, 0x0d950, 0x16554, 0x056a0, 0x09ad0, 0x055d2,
  0x04ae0, 0x0a5b6, 0x0a4d0, 0x0d250, 0x1d255, 0x0b540, 0x0d6a0, 0x0ada2, 0x095b0, 0x14977,
  0x04970, 0x0a4b0, 0x0b4b5, 0x06a50, 0x06d40, 0x1ab54, 0x02b60, 0x09570, 0x052f2, 0x04970,
  0x06566, 0x0d4a0, 0x0ea50, 0x06e95, 0x05ad0, 0x02b60, 0x186e3, 0x092e0, 0x1c8d7, 0x0c950,
  0x0d4a0, 0x1d8a6, 0x0b550, 0x056a0, 0x1a5b4, 0x025d0, 0x092d0, 0x0d2b2, 0x0a950, 0x0b557,
  0x06ca0, 0x0b550, 0x15355, 0x04da0, 0x0a5d0, 0x14573, 0x052d0, 0x0a9a8, 0x0e950, 0x06aa0,
  0x0aea6, 0x0ab50, 0x04b60, 0x0aae4, 0x0a570, 0x05260, 0x0f263, 0x0d950, 0x05b57, 0x056a0,
  0x096d0, 0x04dd5, 0x04ad0, 0x0a4d0, 0x0d4d4, 0x0d250, 0x0d558, 0x0b540, 0x0b5a0, 0x195a6,
  0x095b0, 0x049b0, 0x0a974, 0x0a4b0, 0x0b27a, 0x06a50, 0x06d40, 0x0af46, 0x0ab60, 0x09570,
  0x04af5, 0x04970, 0x064b0, 0x074a3, 0x0ea50, 0x06b58, 0x055c0, 0x0ab60, 0x096d5, 0x092e0,
  0x0c960, 0x0d954, 0x0d4a0, 0x0da50, 0x07552, 0x056a0, 0x0abb7, 0x025d0, 0x092d0, 0x0cab5,
  0x0a950, 0x0b4a0, 0x0baa4, 0x0ad50, 0x055d9, 0x04ba0, 0x0a5b0, 0x15176, 0x052b0, 0x0a930,
  0x07954, 0x06aa0, 0x0ad50, 0x05b52, 0x04b60, 0x0a6e6, 0x0a4e0, 0x0d260, 0x0ea65, 0x0d530,
  0x05aa0, 0x076a3, 0x096d0, 0x04afb, 0x04ad0, 0x0a4d0, 0x1d0b6, 0x0d250, 0x0d520, 0x0dd45,
  0x0b5a0, 0x056d0, 0x055b2, 0x049b0, 0x0a577, 0x0a4b0, 0x0aa50, 0x1b255, 0x06d20, 0x0ada0,
  0x14b63, 0x09370, 0x049f8, 0x04970, 0x064b0, 0x168a6, 0x0ea50, 0x06b20, 0x1a6c4, 0x0aae0,
  0x0a2e0, 0x0d2e3, 0x0c960, 0x0d557, 0x0d4a0, 0x0da50, 0x05d55, 0x056a0, 0x0a6d0, 0x055d4,
  0x052d0, 0x0a9b8, 0x0a950, 0x0b4a0, 0x0b6a6, 0x0ad50, 0x055a0, 0x0aba4, 0x0a5b0, 0x052b0,
  0x0b273, 0x06930, 0x07337, 0x06aa0, 0x0ad50, 0x14b55, 0x04b60, 0x0a570, 0x054e4, 0x0d160,
  0x0e968, 0x0d520, 0x0daa0, 0x16aa6, 0x056d0, 0x04ae0, 0x0a9d4, 0x0a2d0, 0x0d150, 0x0f252,
  0x0d520,
];

const LUNAR_MONTHS = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '冬', '腊'];
const LUNAR_DAYS = ['初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十',
  '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十',
  '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十'];

const resolveTimeWidgetMode = ({ width, height }) => {
  if (width < 260 || height < 140) return 'compact';
  if (width < 520 || height < 260) return 'medium';
  return 'large';
};

const resolveDayPeriod = (hours) => {
  if (hours < 6) return '凌晨';
  if (hours < 9) return '清晨';
  if (hours < 12) return '上午';
  if (hours < 14) return '中午';
  if (hours < 18) return '下午';
  return '晚上';
};

const getLunarDate = (date) => {
  const baseDate = new Date(1900, 0, 31);
  let offset = Math.floor((date - baseDate) / 86400000);
  let year = 1900;
  let daysInYear;

  while (year < 2101 && offset > 0) {
    daysInYear = 348;
    let info = LUNAR_INFO[year - 1900];
    for (let i = 0x8000; i > 0x8; i >>= 1) {
      daysInYear += (info & i) ? 1 : 0;
    }
    const leapMonth = info & 0xf;
    if (leapMonth) {
      daysInYear += (info & 0x10000) ? 30 : 29;
    }
    if (offset < daysInYear) break;
    offset -= daysInYear;
    year++;
  }

  const info = LUNAR_INFO[year - 1900];
  const leapMonth = info & 0xf;
  let month = 1;
  let isLeap = false;

  for (let i = 0; i < 13 && offset > 0; i++) {
    let daysInMonth;
    if (leapMonth > 0 && i === leapMonth) {
      daysInMonth = (info & 0x10000) ? 30 : 29;
      isLeap = true;
    } else {
      const bit = 0x8000 >> (isLeap ? i - 1 : i);
      daysInMonth = (info & bit) ? 30 : 29;
    }
    if (offset < daysInMonth) break;
    offset -= daysInMonth;
    if (!isLeap || i !== leapMonth) month++;
    if (isLeap && i === leapMonth) isLeap = false;
  }

  return {
    month: LUNAR_MONTHS[month - 1] + '月',
    day: LUNAR_DAYS[offset] || '初一',
  };
};

const TimeWidget = memo(function TimeWidget({ preset: presetProp }) {
  const [now, setNow] = useState(() => new Date());
  const [widgetRef, display] = useWidgetDisplayMode(resolveTimeWidgetMode);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const timeText = now.toLocaleTimeString('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  });

  const dateText = now.toLocaleDateString('zh-CN', {
    month: 'long',
    day: 'numeric',
    weekday: 'short'
  });
  const yearText = now.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
  });
  const secondsText = now.toLocaleTimeString('zh-CN', {
    second: '2-digit',
  });
  const periodText = resolveDayPeriod(now.getHours());

  const lunar = useMemo(() => getLunarDate(now), [now.getFullYear(), now.getMonth(), now.getDate()]);
  const preset = presetProp || readWidgetPreset('time');
  const isClockVariant = preset.variant === 'clock';
  const isCompact = display.mode === 'compact';
  const isLarge = display.mode === 'large';
  const isTight = display.width < 190 || display.height < 108;
  const isMicro = display.width < 160 || display.height < 90;
  const isMicroSquare = isMicro && Math.abs(display.width - display.height) <= 24;
  const isXsRectanglePreset = preset.shape === 'rectangle' && preset.size === 'xs';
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
          {!isTight ? (
            <span className="widget-chip">
              <MdAutoAwesome />
              <span>{lunar.month}{lunar.day}</span>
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
