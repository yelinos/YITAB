import { describe, expect, test } from 'bun:test';
import { backgroundChoices, initialBackground, selectBackground } from './model';
import { CACHE_KEY, REVISION_KEY, consumePreparedKey, invalidateStartupSource, readPreviewCache, savePreview, sourceRevision } from './cache';
import { imageAppearance } from './appearance';

const preview = 'data:image/jpeg;base64,YQ==';
const storageFor = (settings = {}) => {
  const values = new Map(Object.entries(settings));
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: (key) => values.delete(key),
  };
};

describe('wallpaper startup selection', () => {
  test('ships a small preview of the same bundled wallpaper even on a cold start', () => {
    const storage = storageFor();
    const selected = selectBackground(storage);
    expect(selected.data.url).toBe('/offline-images/1.png');
    expect(selected.preview).toStartWith('data:image/jpeg;base64,');
    expect(selected.preview.length).toBeLessThan(16_000);
    expect(initialBackground({ localStorage: storage, __YITAB_STARTUP__: selected })).toBe(selected);
  });

  test('reserves a prepared random choice and reuses it without reselecting in the app', () => {
    const storage = storageFor({ customBackground: JSON.stringify(['data:image/jpeg;base64,one', 'data:image/jpeg;base64,two']) });
    const revision = sourceRevision(storage);
    savePreview(storage, revision, { key: 'custom:1', preview }, true);
    const selected = selectBackground(storage, { random: () => 0 });
    expect(selected.key).toBe('custom:1');
    expect(selected.data.url).toEndWith('two');
    expect(selected.preview).toBe(preview);
    consumePreparedKey(storage, revision, selected.key);
    expect(selectBackground(storage, { random: () => 0 }).key).toBe('custom:0');
    expect(selectBackground(storage, { exclude: 'custom:0', prepared: false }).key).toBe('custom:1');
  });

  test('source edits invalidate both prepared and in-flight preview writes', () => {
    const storage = storageFor();
    const selected = selectBackground(storage);
    savePreview(storage, selected.revision, { key: selected.key, preview }, true);
    invalidateStartupSource(storage, 'customBackground', '[]', '["new"]');
    expect(readPreviewCache(storage, selected.revision)).toEqual([]);
    expect(savePreview(storage, selected.revision, { key: 'stale', preview })).toBe(false);
    expect(initialBackground({ localStorage: storage, __YITAB_STARTUP__: selected })).toBeNull();
  });

  test('appearance changes preserve raw preview pixels and use current theme values', () => {
    const storage = storageFor({ brightness: '90', brightnessDark: '40', blur: '12', backgroundFilters: '["sepia","sepia"]', 'backgroundFilterAmount.sepia': '50' });
    const revision = sourceRevision(storage);
    savePreview(storage, revision, { key: 'offline:1', preview });
    invalidateStartupSource(storage, 'brightnessDark', '70', '40');
    expect(storage.getItem(REVISION_KEY)).toBe(revision);
    const read = (key) => storage.getItem(key);
    expect(imageAppearance(read, false)).toEqual({ filter: 'blur(12px) sepia(50%)', brightness: 0.9 });
    expect(imageAppearance(read, true).brightness).toBe(0.4);
    storage.setItem('brightnessDark', '0');
    expect(imageAppearance(read, true).brightness).toBe(0);
  });

  test('rejects corrupted caches, bounds their size and tolerates full storage', () => {
    const storage = storageFor();
    const revision = sourceRevision(storage);
    storage.setItem(CACHE_KEY, '{broken');
    expect(readPreviewCache(storage, revision)).toEqual([]);
    for (let index = 0; index < 8; index++) savePreview(storage, revision, { key: String(index), preview });
    expect(readPreviewCache(storage, revision)).toHaveLength(4);
    expect(savePreview(storage, revision, { key: 'large', preview: 'x'.repeat(50_000) })).toBe(false);
    storage.setItem = () => { throw new Error('quota'); };
    expect(savePreview(storage, revision, { key: 'new', preview })).toBe(false);
    expect(() => invalidateStartupSource(storage, 'backgroundType', 'custom', 'online')).not.toThrow();
  });

  test('respects disabled backgrounds, hidden bundled images and offline choices', () => {
    expect(selectBackground(storageFor({ background: 'false' }))).toBeNull();
    const hidden = selectBackground(storageFor({ offlineBackgroundHidden: '[1]' }));
    expect(hidden.data.style).toBe('background:#000');
    const offline = storageFor({ offlineMode: 'true', customBackground: '["https://example.test/wall.jpg"]' });
    expect(selectBackground(offline).data.url).toBe('/offline-images/1.png');
  });

  test('uses the queued online image and its thumbnail without waiting for a feed request', () => {
    const data = { type: 'online', url: 'https://images.test/full.jpg', photoInfo: { previewUrl: 'https://images.test/small.jpg' } };
    const storage = storageFor({ backgroundType: 'online', onlineBackgroundBuffer: JSON.stringify([{ provider: 'bing', data }]) });
    const selected = selectBackground(storage);
    expect(selected.data).toEqual(data);
    expect(selected.preview).toBe(data.photoInfo.previewUrl);
    savePreview(storage, selected.revision, { key: selected.key, preview, data });
    storage.setItem('onlineBackgroundBuffer', '[]');
    expect(selectBackground(storage).data).toEqual(data);
  });

  test('retains legacy color modes and blocks unknown filter expressions', () => {
    const choices = backgroundChoices(storageFor({ backgroundType: 'random_gradient' }));
    expect(choices[0].data.style).toContain('linear-gradient');
    const storage = storageFor({ backgroundFilters: '["none","constructor","url(bad)"]' });
    expect(imageAppearance((key) => storage.getItem(key), false).filter).toBe('none');
  });
});
