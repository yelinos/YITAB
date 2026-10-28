import { describe, expect, test } from 'bun:test';
import { getEngineDropdownLayout } from './engineDropdownLayout';

describe('engine menu viewport bounds', () => {
  test('uses the footer button space when multiline input fills the screen', () => {
    const layout = getEngineDropdownLayout({
      anchor: { left: 12, top: 572, bottom: 608 }, viewportWidth: 360, viewportHeight: 640,
    });
    expect(layout.placement).toBe('top');
    expect(layout.maxHeight).toBe(552);
    expect(layout.width).toBe(180);
  });

  test('keeps wide menus within both viewport edges at every screen scale', () => {
    for (const scale of [0.7, 1, 1.5, 2]) {
      for (const left of [0, 12, 280]) {
        const layout = getEngineDropdownLayout({
          anchor: { left, top: 100, bottom: 100 + 36 * scale },
          viewportWidth: 360, viewportHeight: 640, scale, preferredWidth: 500,
        });
        const screenLeft = left + layout.offsetX * scale;
        expect(screenLeft).toBeGreaterThanOrEqual(8);
        expect(screenLeft + layout.width * scale).toBeLessThanOrEqual(352.001);
        expect(layout.placement).toBe('bottom');
      }
    }
  });
});
