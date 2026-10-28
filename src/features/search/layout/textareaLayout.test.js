import { describe, expect, test } from 'bun:test';
import { getTextareaExpansion } from './textareaLayout';

describe('multiline search viewport bounds', () => {
  test('keeps long input inside the viewport at combined screen/search scales', () => {
    for (const scale of [0.25, 0.5, 1, 2, 3, 6]) {
      const baseTop = 200;
      const result = getTextareaExpansion({
        baseHeight: 52,
        desiredExtraHeight: 1200,
        scale,
        baseTop,
        viewportHeight: 639,
      });
      const top = baseTop - result.offset * scale;
      expect(top).toBeGreaterThanOrEqual(100);
      expect(top + result.height * scale).toBeLessThanOrEqual(619);
      expect(result.height).toBeGreaterThanOrEqual(52);
    }
  });

  test('uses space below before moving the search box upward', () => {
    expect(getTextareaExpansion({
      baseHeight: 52, desiredExtraHeight: 48, scale: 2, baseTop: 200, viewportHeight: 639,
    })).toEqual({ height: 100, offset: 0 });
  });

  test('retains fractional offsets without rounding beyond the bottom edge', () => {
    const result = getTextareaExpansion({
      baseHeight: 52, desiredExtraHeight: 1200, scale: 2, baseTop: 120, viewportHeight: 639,
    });
    expect(result).toEqual({ height: 259, offset: 9.5 });
    expect(120 - result.offset * 2 + result.height * 2).toBe(619);
  });

  test('collapses an earlier expansion when no space remains', () => {
    expect(getTextareaExpansion({
      baseHeight: 52, desiredExtraHeight: 1200, scale: 1, baseTop: 100, viewportHeight: 172,
    })).toEqual({ height: 52, offset: 0 });
  });

  test('reserves space for scaled search controls and preset decorations', () => {
    const result = getTextareaExpansion({
      baseHeight: 52, desiredExtraHeight: 1200, scale: 2,
      baseTop: 220, viewportHeight: 639, topReserve: 122, bottomReserve: 56,
    });
    const top = 220 - result.offset * 2;
    expect(top).toBeGreaterThanOrEqual(122);
    expect(top + result.height * 2).toBeLessThanOrEqual(583);
  });
});
