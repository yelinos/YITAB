import { expect, test } from 'bun:test';
import { buildDefaultEntries } from './defaultsModel';
import { isRetiredAnimationSetting, removeRetiredAnimationSettings } from './retiredAnimationSettings';

test('removes old animation choices without changing other user settings', () => {
  const entries = new Map([
    ['animations', 'false'], ['animationSpeed', '2'], ['animationStyle', 'spring'],
    ['animBackgroundTransitionStyle', 'slide'], ['animBackgroundTransitionSpeed', '3'],
    ['animTooltip', 'false'], ['animTooltipSpeed', '4'], ['searchAnimation', 'pulse'],
    ['animPresetNeonIconFlickerSpeed', '2'], ['animPresetMinimalTypeSelect', 'false'],
    ['theme', 'dark'], ['searchStylePreset', 'aurora'], ['customcss', '.card {color:red}'],
    ['animUnknownControl', 'keep'],
  ]);
  const removed = [];
  const storage = {
    keys: () => [...entries.keys()],
    remove: (key) => { removed.push(key); entries.delete(key); },
  };
  removeRetiredAnimationSettings(storage);
  expect([...entries.entries()]).toEqual([
    ['theme', 'dark'], ['searchStylePreset', 'aurora'], ['customcss', '.card {color:red}'],
    ['animUnknownControl', 'keep'],
  ]);
  expect(removed.length).toBe(10);
  removed.length = 0;
  removeRetiredAnimationSettings(storage);
  expect(removed).toEqual([]);
});

test('fresh installs do not create animation controls', () => {
  expect(buildDefaultEntries().some(([key]) => isRetiredAnimationSetting(key))).toBe(false);
});
