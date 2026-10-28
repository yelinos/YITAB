import { describe, expect, test } from 'bun:test';
import { createClockFormatters, startVisibilityClock } from './clockTime';

describe('time widget formatting and scheduling', () => {
  test('reuses calendar text during a day and refreshes at midnight', () => {
    const formatters = createClockFormatters('zh-CN');
    const first = new Date(2026, 9, 1, 23, 59, 58);
    const second = new Date(2026, 9, 1, 23, 59, 59);
    const nextDay = new Date(2026, 9, 2, 0, 0, 0);
    expect(formatters.calendar(second)).toBe(formatters.calendar(first));
    expect(formatters.time(first)).toBe(first.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false }));
    expect(formatters.seconds(second)).toBe(second.toLocaleTimeString('zh-CN', { second: '2-digit' }));
    expect(formatters.calendar(nextDay)).not.toBe(formatters.calendar(first));
    expect(formatters.calendar(nextDay).date).toBe(nextDay.toLocaleDateString('zh-CN', { month: 'long', day: 'numeric', weekday: 'short' }));
  });

  test('aligns ticks, suspends hidden tabs and resumes without stale time', () => {
    let timestamp = 1250;
    let listener;
    let queued;
    let cleared = 0;
    const ticks = [];
    const page = {
      visibilityState: 'visible',
      addEventListener: (_, callback) => { listener = callback; },
      removeEventListener: (_, callback) => { if (listener === callback) listener = null; },
    };
    const stop = startVisibilityClock({
      document: page, interval: 1000, onTick: (date) => ticks.push(date.getTime()), now: () => timestamp,
      setTimer: (callback, delay) => { queued = { callback, delay }; return 1; },
      clearTimer: () => { cleared += 1; queued = null; },
    });
    expect(queued.delay).toBe(750);
    timestamp = 2000;
    queued.callback();
    expect(ticks).toEqual([1250, 2000]);
    expect(queued.delay).toBe(1000);
    page.visibilityState = 'hidden';
    listener();
    expect(queued).toBeNull();
    timestamp = 73200;
    page.visibilityState = 'visible';
    listener();
    expect(ticks.at(-1)).toBe(73200);
    expect(queued.delay).toBe(800);
    stop();
    expect(queued).toBeNull();
    expect(listener).toBeNull();
    expect(cleared).toBeGreaterThan(0);
  });

  test('minute-only cards wait until the next minute', () => {
    let delay;
    const stop = startVisibilityClock({
      document: { visibilityState: 'visible', addEventListener() {}, removeEventListener() {} },
      interval: 60000, onTick() {}, now: () => 1250,
      setTimer: (_, nextDelay) => { delay = nextDelay; return 1; }, clearTimer() {},
    });
    expect(delay).toBe(58750);
    stop();
  });
});
