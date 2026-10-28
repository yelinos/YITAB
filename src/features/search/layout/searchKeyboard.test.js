import { describe, expect, test } from 'bun:test';
import { getSearchEnterAction } from './searchKeyboard';

describe('search input keyboard behavior', () => {
  test('does not search or prevent candidate confirmation during IME composition', () => {
    for (const multiline of [true, false]) {
      expect(getSearchEnterAction({ key: 'Enter', isComposing: true }, multiline)).toBe('none');
      expect(getSearchEnterAction({ key: 'Enter', keyCode: 229 }, multiline)).toBe('none');
    }
  });

  test('reserves Shift+Enter for a newline only when multiline input is enabled', () => {
    expect(getSearchEnterAction({ key: 'Enter', shiftKey: true }, true)).toBe('newline');
    expect(getSearchEnterAction({ key: 'Enter', shiftKey: true }, false)).toBe('prevent');
    expect(getSearchEnterAction({ key: 'Enter' }, true)).toBe('search');
    expect(getSearchEnterAction({ key: 'Enter' }, false)).toBe('search');
    expect(getSearchEnterAction({ key: 'ArrowDown' }, true)).toBe('none');
  });
});
