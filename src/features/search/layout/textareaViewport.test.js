import { describe, expect, test } from 'bun:test';
import { createTextareaViewport } from './textareaViewport';

const setup = () => {
  let nextId = 0;
  const frames = new Map();
  const viewport = createTextareaViewport(
    (callback) => { frames.set(++nextId, callback); return nextId; },
    (id) => frames.delete(id),
  );
  const value = '已经输入的文字需要从多行模式的首行开始显示。'.repeat(20);
  const textarea = {
    value,
    selectionStart: value.length, selectionEnd: value.length, selectionDirection: 'none',
    scrollTop: 150, scrollLeft: 240, isConnected: true,
  };
  const flush = () => {
    const callbacks = [...frames.values()];
    frames.clear();
    callbacks.forEach((callback) => callback());
  };
  return { viewport, textarea, frames, flush };
};

describe('multiline input start position', () => {
  test('resets single-line scroll offsets after expansion without changing text or selection', () => {
    const { viewport, textarea, flush } = setup();
    const value = textarea.value;
    viewport.sync(textarea, false);
    expect(textarea.scrollLeft).toBe(240);
    viewport.sync(textarea, true);
    expect([textarea.scrollTop, textarea.scrollLeft]).toEqual([0, 0]);
    textarea.scrollTop = 120; // 模拟浏览器在换行重排后保持光标可见。
    flush();
    expect(textarea.scrollTop).toBe(0);
    expect(textarea.value).toBe(value);
    expect([textarea.selectionStart, textarea.selectionEnd]).toEqual([value.length, value.length]);
  });

  test('does not reset scrolling during subsequent typing or layout updates', () => {
    const { viewport, textarea, flush, frames } = setup();
    viewport.sync(textarea, true);
    flush();
    textarea.value += '继续输入';
    textarea.scrollTop = 90;
    viewport.sync(textarea, true);
    expect(textarea.scrollTop).toBe(90);
    expect(frames.size).toBe(0);
  });

  test('does not override input or cursor movement before the deferred correction', () => {
    for (const change of ['value', 'selectionStart', 'selectionEnd', 'selectionDirection']) {
      const { viewport, textarea, flush } = setup();
      viewport.sync(textarea, true);
      if (change === 'value') textarea.value += '新输入';
      else if (change === 'selectionDirection') textarea.selectionDirection = 'backward';
      else textarea[change] = 10;
      textarea.scrollTop = 90;
      flush();
      expect(textarea.scrollTop).toBe(90);
    }
  });

  test('cancels correction when collapsing or unmounting and resets on the next expansion', () => {
    const { viewport, textarea, frames } = setup();
    viewport.sync(textarea, true);
    viewport.sync(textarea, false);
    expect(frames.size).toBe(0);
    textarea.scrollTop = 90;
    viewport.sync(textarea, true);
    expect(textarea.scrollTop).toBe(0);
    viewport.dispose();
    expect(frames.size).toBe(0);
  });
});
