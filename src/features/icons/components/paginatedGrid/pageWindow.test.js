import { describe, expect, test } from 'bun:test';
import { getPageWindow } from './pageWindow';

describe('bookmark page rendering window', () => {
  test('keeps the current page and its neighbors available for swiping', () => {
    expect(getPageWindow(0, 1)).toEqual([0]);
    expect(getPageWindow(0, 144)).toEqual([0, 1]);
    expect(getPageWindow(1, 144)).toEqual([0, 1, 2]);
    expect(getPageWindow(143, 144)).toEqual([142, 143]);
  });
  test('bounds rendered pages independently of bookmark count and distant jumps', () => {
    expect(getPageWindow(50000, 100000)).toEqual([49999, 50000, 50001]);
    expect(getPageWindow(40, 144)).toEqual([39, 40, 41]);
    expect(getPageWindow(142, 144)).toContain(143);
  });
  test('clamps the window after the folder or page capacity changes', () => {
    expect(getPageWindow(143, 3)).toEqual([1, 2]);
    expect(getPageWindow(-1, 5)).toEqual([0, 1]);
    expect(getPageWindow(0, 0)).toEqual([0]);
  });
});
