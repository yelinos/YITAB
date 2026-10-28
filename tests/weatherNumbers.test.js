import { describe, expect, test } from 'bun:test';
import { formatWeatherNumber, toWeatherNumber } from '../src/features/widgets/api/weatherNumbers';

describe('weather readings', () => {
  test('keeps missing and malformed API readings unavailable', () => {
    for (const value of [null, undefined, '', '   ', false, true, [], {}, NaN, Infinity, 'unknown']) {
      expect(toWeatherNumber(value)).toBeNull();
      expect(formatWeatherNumber(value)).toBe('--');
    }
  });

  test('preserves real zero, negative temperatures and numeric API strings', () => {
    expect(toWeatherNumber(0)).toBe(0);
    expect(toWeatherNumber('0')).toBe(0);
    expect(formatWeatherNumber(0)).toBe('0');
    expect(formatWeatherNumber(' 0 ')).toBe('0');
    expect(formatWeatherNumber(-5.6)).toBe('-6');
    expect(formatWeatherNumber('26.7')).toBe('27');
    expect(formatWeatherNumber(26.7, 1)).toBe('26.7');
  });
});
