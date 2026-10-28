import { describe, expect, test } from 'bun:test';
import { upgradePresetSearchCss } from './presetCss';

const legacyCss = `:root { --preset-accent: #123456; }
.searchBar input[type='text'] {
  background: #fff;
  border: 1px solid #aaa;
  box-shadow: 0 1px 12px #000;
  border-radius: 18px;
  color: #123456;
}
.searchBar input[type='text']::placeholder { color: #aaa; }
.searchDropdown { background: #fff; }`;
const presets = [{ id: 'custom', tokens: { accent: '#123456' } }];

describe('saved token preset search CSS compatibility', () => {
  test('applies the frame styles to the search bar and text styles to the textarea', () => {
    const css = upgradePresetSearchCss(legacyCss, 'custom', presets);
    expect(css).toContain('#center .searchBar {\n  background: #fff;');
    expect(css).toContain('border-radius: 18px;\n}');
    expect(css).toContain('textarea.searchTextarea {\n  color: #123456;');
    expect(css).toContain('textarea.searchTextarea::placeholder { color: #aaa; }');
    expect(css).toContain('.searchDropdown { background: #fff; }');
    expect(css).not.toContain("input[type='text']");
  });

  test('does not change raw CSS or an inactive preset', () => {
    expect(upgradePresetSearchCss(legacyCss, 'default', presets)).toBe(legacyCss);
    expect(upgradePresetSearchCss(legacyCss, 'legacy', [
      { id: 'legacy', rawCss: legacyCss },
    ])).toBe(legacyCss);
  });

  test('keeps the upgrade idempotent for current presets', () => {
    const css = upgradePresetSearchCss(legacyCss, 'custom', presets);
    expect(upgradePresetSearchCss(css, 'custom', presets)).toBe(css);
  });

  test('accepts empty or invalid persisted values', () => {
    expect(upgradePresetSearchCss(null, 'custom', presets)).toBeNull();
    expect(upgradePresetSearchCss('', 'custom', presets)).toBe('');
    expect(upgradePresetSearchCss(legacyCss, 'custom', null)).toBe(legacyCss);
  });
});
