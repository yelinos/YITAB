import { describe, expect, test } from 'bun:test';
import { applyPresetUi, getPresetUiVariables } from './presetUi';

const presets = [{ id: 'violet', tokens: {
  accent: '#5135af', panelBg: '#faf8ff', cardBg: '#ffffff', divider: '#d7cdea',
  textColor: '#201b2f', mutedColor: '#716681', radius: 18, shadow: 35,
} }];

const createRoot = () => {
  const values = new Map([['--unrelated-user-property', 'preserved']]);
  const writes = [];
  return {
    dataset: {}, values, writes,
    style: {
      getPropertyValue: (name) => values.get(name) || '',
      setProperty: (name, value) => { values.set(name, value); writes.push(name); },
      removeProperty: (name) => { values.delete(name); writes.push(name); },
    },
  };
};

describe('preset control theme isolation', () => {
  test('uses the active custom tokens without changing the saved preset', () => {
    const before = JSON.stringify(presets);
    const theme = getPresetUiVariables('violet', presets);
    expect(theme['--ui-accent']).toBe('#5135af');
    expect(theme['--ui-accent-ink']).toBe('#ffffff');
    expect(theme['--ui-control-radius']).toBe('18px');
    expect(JSON.stringify(presets)).toBe(before);
    expect(getPresetUiVariables('missing', presets)).toEqual({});
  });

  test('clears custom overrides when switching to either built-in preset', () => {
    for (const builtin of ['default', 'endfield']) {
      const root = createRoot();
      applyPresetUi(root, 'violet', presets);
      applyPresetUi(root, builtin, presets);
      expect(root.dataset.uiPreset).toBe(builtin);
      expect(root.values.has('--ui-accent')).toBe(false);
      expect(root.values.has('--ui-control-radius')).toBe(false);
      expect(root.values.get('--unrelated-user-property')).toBe('preserved');
    }
  });

  test('removes old fields when switching to an incomplete custom preset', () => {
    const root = createRoot();
    applyPresetUi(root, 'violet', presets);
    applyPresetUi(root, 'sparse', [{ id: 'sparse', tokens: { accent: '#fff' } }]);
    expect(root.values.get('--ui-accent')).toBe('#fff');
    expect(root.values.get('--ui-accent-ink')).toBe('#101719');
    expect(root.values.has('--ui-card')).toBe(false);
  });

  test('rejects CSS fragments and limits persisted geometry values', () => {
    const theme = getPresetUiVariables('bad', [{ id: 'bad', tokens: {
      accent: '#fff; color:red', panelBg: 'url(https://example.invalid)',
      radius: 9000, shadow: 'not-a-number',
    } }]);
    expect(theme['--ui-accent']).toBeUndefined();
    expect(theme['--ui-panel']).toBeUndefined();
    expect(theme['--ui-shadow']).toBeUndefined();
    expect(theme['--ui-card-radius']).toBe('28px');
    expect(getPresetUiVariables('violet', null)).toEqual({});
  });

  test('reapplying unchanged settings performs no style writes', () => {
    const root = createRoot();
    applyPresetUi(root, 'violet', presets);
    root.writes.length = 0;
    applyPresetUi(root, 'violet', presets);
    expect(root.writes).toEqual([]);
  });
});
