import { describe, expect, test } from 'bun:test';
import { finishStartup } from './startupPaint';

const createPage = () => {
  const attributes = new Set(['data-startup-pending']);
  const frames = [];
  const root = {
    hasAttribute: (name) => attributes.has(name),
    removeAttribute: (name) => attributes.delete(name),
  };
  return {
    root,
    requestFrame: (callback) => frames.push(callback),
    paint: () => frames.splice(0).forEach((callback) => callback()),
    frames,
  };
};

describe('startup canvas handoff', () => {
  test('keeps the startup wallpaper until the main background has painted', () => {
    const page = createPage();
    finishStartup(page);
    expect(page.root.hasAttribute('data-startup-pending')).toBe(true);
    page.paint();
    expect(page.root.hasAttribute('data-startup-pending')).toBe(true);
    page.paint();
    expect(page.root.hasAttribute('data-startup-pending')).toBe(false);
  });

  test('coalesces repeated readiness events and stops scheduling after startup', () => {
    const page = createPage();
    finishStartup(page);
    finishStartup(page);
    expect(page.frames).toHaveLength(1);
    page.paint();
    finishStartup(page);
    expect(page.frames).toHaveLength(1);
    page.paint();
    finishStartup(page);
    expect(page.frames).toHaveLength(0);
  });

  test('does not require browser globals and falls back when frames are unavailable', () => {
    expect(() => finishStartup({ root: null })).not.toThrow();
    const page = createPage();
    finishStartup({ root: page.root, requestFrame: null });
    expect(page.root.hasAttribute('data-startup-pending')).toBe(false);
  });
});
