export const CACHE_KEY = 'backgroundStartupCache';
export const REVISION_KEY = 'backgroundSourceRevision';
const MAX_ENTRIES = 4;
const MAX_PREVIEW_LENGTH = 48_000;

const SOURCE_KEYS = new Set([
  'background', 'backgroundType', 'customBackground', 'offlineMode',
  'offlineBackgroundHidden', 'backgroundColourMode', 'customBackgroundColour',
  'welcomeTab', 'welcomeImage',
]);
export const isStartupSourceKey = (key) => SOURCE_KEYS.has(key);

export const parseJson = (value, fallback) => {
  try { return value ? JSON.parse(value) : fallback; } catch { return fallback; }
};

export function invalidateStartupSource(storage, key, previous, value) {
  if (!SOURCE_KEYS.has(key) || previous === value) return;
  try {
    storage.removeItem(CACHE_KEY);
    storage.setItem(REVISION_KEY, `${Date.now()}-${Math.random()}`);
  } catch { /* 缓存失效不能影响设置本身的写入。 */ }
}

export function sourceRevision(storage) {
  let revision = storage.getItem(REVISION_KEY);
  if (!revision) {
    revision = `${Date.now()}-${Math.random()}`;
    try { storage.setItem(REVISION_KEY, revision); } catch { }
  }
  return revision;
}

export function readPreviewCache(storage, revision) {
  const cache = parseJson(storage.getItem(CACHE_KEY), null);
  if (cache?.version !== 1 || cache.revision !== revision || !Array.isArray(cache.entries)) return [];
  return cache.entries.filter((entry) => entry && typeof entry.key === 'string' &&
    typeof entry.preview === 'string' && entry.preview.length <= MAX_PREVIEW_LENGTH &&
    (/^data:image\/(?:jpeg|png|webp);base64,[a-z\d+/=]+$/i.test(entry.preview) ||
      /^https?:\/\/[^\s<>]+$/i.test(entry.preview))).slice(0, MAX_ENTRIES);
}

export function savePreview(storage, revision, entry, next = false) {
  if (storage.getItem(REVISION_KEY) !== revision || !entry?.preview ||
    entry.preview.length > MAX_PREVIEW_LENGTH) return false;
  try {
    const entries = readPreviewCache(storage, revision).filter((item) => item.key !== entry.key);
    entries.unshift(entry);
    const previous = parseJson(storage.getItem(CACHE_KEY), null);
    storage.setItem(CACHE_KEY, JSON.stringify({
      version: 1, revision, entries: entries.slice(0, MAX_ENTRIES),
      next: next ? entry.key : previous?.next,
    }));
    return true;
  } catch { return false; }
}

export function readPreparedKey(storage, revision) {
  const cache = parseJson(storage.getItem(CACHE_KEY), null);
  return cache?.revision === revision ? cache.next : null;
}

export function consumePreparedKey(storage, revision, key) {
  const cache = parseJson(storage.getItem(CACHE_KEY), null);
  if (cache?.revision !== revision || cache.next !== key) return;
  try { storage.setItem(CACHE_KEY, JSON.stringify({ ...cache, next: null })); } catch { }
}
