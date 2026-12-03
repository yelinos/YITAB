import offlineImages from '../features/background/offline_images.json';
import offlinePreviews from '../features/background/offline_previews.json';
import videoCheck from '../features/background/api/videoCheck';
import { randomColourStyleBuilder } from '../features/background/api/randomColour';
import { parseJson, readPreparedKey, readPreviewCache, sourceRevision } from './cache';

export function backgroundType(read) {
  const type = read('backgroundType');
  if (!type || type === 'api' || type === 'photo_pack') return 'custom';
  if (type === 'random_colour' || type === 'random_gradient') return 'colour';
  return type;
}

export function backgroundChoices(storage) {
  const read = (key) => storage.getItem(key);
  if (read('background') === 'false') return [];
  if (read('welcomeTab')) {
    const data = parseJson(read('welcomeImage'), null);
    if (data?.url || data?.style) return [{ key: 'welcome', data }];
  }
  const type = backgroundType(read);
  if (type === 'colour') {
    const legacy = read('backgroundType');
    const mode = legacy === 'random_colour' || legacy === 'random_gradient'
      ? legacy : read('backgroundColourMode') || 'custom';
    const data = mode === 'random_colour' || mode === 'random_gradient'
      ? randomColourStyleBuilder(mode)
      : { type, style: `background:${read('customBackgroundColour') || 'rgb(0,0,0)'}` };
    return [{ key: 'colour', data }];
  }
  if (type === 'online') {
    const buffer = parseJson(read('onlineBackgroundBuffer'), []);
    return (Array.isArray(buffer) ? buffer : []).filter((item) =>
      item?.provider === 'bing' && typeof item.data?.url === 'string')
      .map((item) => ({ key: `online:${item.data.url}`, data: item.data }));
  }
  if (type !== 'custom') return [];
  const stored = parseJson(read('customBackground'), []);
  const custom = Array.isArray(stored) ? stored.filter((url) => typeof url === 'string') : [];
  const choices = custom.map((url, index) => ({
    key: `custom:${index}`, data: { url, type, video: videoCheck(url), photoInfo: {} },
  })).filter(({ data }) => read('offlineMode') !== 'true' || data.url.startsWith('data:'));
  if (choices.length) return choices;
  const hidden = parseJson(read('offlineBackgroundHidden'), []);
  const offline = Object.values(offlineImages).flatMap((entry) => entry.photo || [])
    .filter((id) => !Array.isArray(hidden) || !hidden.includes(id))
    .map((id) => ({
      key: `offline:${id}`, data: { url: `/offline-images/${id}.png`, type, photoInfo: {} },
      ...offlinePreviews[id],
    }));
  return offline.length ? offline : [{ key: 'offline:none', data: { type, style: 'background:#000', photoInfo: {} } }];
}

export function selectBackground(storage, { exclude, random = Math.random, prepared = true } = {}) {
  const revision = sourceRevision(storage);
  const choices = backgroundChoices(storage);
  const entries = readPreviewCache(storage, revision);
  if (!choices.length && backgroundType((key) => storage.getItem(key)) === 'online') {
    choices.push(...entries.filter((entry) => entry.data?.type === 'online'));
  }
  const candidates = choices.length > 1 ? choices.filter((item) => item.key !== exclude) : choices;
  const nextKey = prepared && readPreparedKey(storage, revision);
  const choice = candidates.find((item) => item.key === nextKey) || candidates[Math.floor(random() * candidates.length)];
  if (!choice) return null;
  const cached = entries.find((entry) => entry.key === choice.key);
  return {
    ...choice, revision,
    preview: cached?.preview || choice.preview || choice.data.photoInfo?.previewUrl ||
      (!choice.data.video ? choice.data.url : undefined),
    color: cached?.color || choice.color,
  };
}

export function initialBackground(scope = globalThis) {
  const initial = scope.__YITAB_STARTUP__;
  try {
    if (initial && scope.localStorage.getItem('backgroundSourceRevision') === initial.revision) return initial;
  } catch { }
  return null;
}
