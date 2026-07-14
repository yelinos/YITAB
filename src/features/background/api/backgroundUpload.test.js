import { describe, expect, test } from 'bun:test';

import {
  estimateStorageUsageWithOverride,
  getBackgroundMediaKind,
  hasStorageCapacity,
  upsertBackground,
} from './backgroundUpload';

const createStorage = (values) => ({
  keys: () => Object.keys(values),
  get: (key) => values[key] ?? null,
});

describe('background upload helpers', () => {
  test('detects media kind from MIME type or extension', () => {
    expect(getBackgroundMediaKind({ type: 'video/mp4', name: 'upload' })).toBe('video');
    expect(getBackgroundMediaKind({ type: '', name: 'clip.WEBM' })).toBe('video');
    expect(getBackgroundMediaKind({ type: 'image/png', name: 'upload' })).toBe('image');
    expect(getBackgroundMediaKind({ type: '', name: 'wallpaper.webp' })).toBe('image');
    expect(getBackgroundMediaKind({ type: 'application/pdf', name: 'file.pdf' })).toBeNull();
  });

  test('replaces index zero without mutating the original list', () => {
    const backgrounds = ['first', 'second'];
    const result = upsertBackground(backgrounds, 'replacement', 0);

    expect(result).toEqual(['replacement', 'second']);
    expect(backgrounds).toEqual(['first', 'second']);
  });

  test('appends when no valid target index is provided', () => {
    expect(upsertBackground(['first'], 'second')).toEqual(['first', 'second']);
    expect(upsertBackground(['first'], 'second', -1)).toEqual(['first', 'second']);
  });

  test('replaces the stored value instead of double-counting it', () => {
    const storage = createStorage({ customBackground: 'old-value', theme: 'dark' });
    const usage = estimateStorageUsageWithOverride(storage, 'customBackground', 'new-value');
    const expected = new TextEncoder().encode(JSON.stringify({
      customBackground: 'new-value',
      theme: 'dark',
    })).length;

    expect(usage).toBe(expected);
    expect(hasStorageCapacity(storage, 'customBackground', 'new-value', expected)).toBe(true);
    expect(hasStorageCapacity(storage, 'customBackground', 'new-value', expected - 1)).toBe(false);
  });
});
