import { backgroundChoices, initialBackground, selectBackground } from './model';
import { readPreviewCache, REVISION_KEY, savePreview, sourceRevision } from './cache';

let generation = 0;

function snapshot(media) {
  try {
    const width = media.naturalWidth || media.videoWidth;
    const height = media.naturalHeight || media.videoHeight;
    if (!width || !height) return null;
    const canvas = document.createElement('canvas');
    const scale = Math.min(320 / width, 320 / height, 1);
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    canvas.getContext('2d').drawImage(media, 0, 0, canvas.width, canvas.height);
    const preview = canvas.toDataURL('image/webp', 0.6);
    const average = document.createElement('canvas');
    average.width = average.height = 1;
    const context = average.getContext('2d');
    context.drawImage(canvas, 0, 0, 1, 1);
    const pixel = context.getImageData(0, 0, 1, 1).data;
    const color = pixel[3] < 255 ? 'transparent' :
      `#${Array.from(pixel).slice(0, 3).map((part) => part.toString(16).padStart(2, '0')).join('')}`;
    return { preview, color };
  } catch { return null; } // 跨域图片不能导出像素时，沿用图源缩略图和浏览器缓存。
}

function loadMedia(data) {
  return new Promise((resolve) => {
    const media = data.video ? document.createElement('video') : new Image();
    let done = false;
    const finish = (loaded) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      media.onload = media.onerror = media.onloadeddata = null;
      if (!loaded) media.src = '';
      resolve(loaded ? media : null);
    };
    const timer = setTimeout(() => finish(false), 10_000);
    media.onload = media.onloadeddata = () => finish(true);
    media.onerror = () => finish(false);
    if (data.video) {
      media.muted = true;
      media.preload = 'auto';
    } else {
      media.decoding = 'async';
      media.fetchPriority = 'low';
    }
    media.src = data.url;
  });
}

const entryFor = (choice, pixels) => ({
  key: choice.key,
  ...pixels,
  ...(choice.data.type === 'online' ? { data: choice.data } : {}),
});

async function prepareNext(revision, current, token) {
  if (current.data.type === 'online') {
    const { prepareOnlineBackground } = await import('../features/background/api/onlineBackground');
    await prepareOnlineBackground();
  }
  if (token !== generation || localStorage.getItem(REVISION_KEY) !== revision) return;
  const next = selectBackground(localStorage, { exclude: current.key, prepared: false });
  if (!next?.data.url) return;
  if (next.data.type === 'online' && next.data.photoInfo?.previewUrl) {
    // 在线队列已预热原图和缩略图，不为导出像素再发一次跨域原图请求。
    savePreview(localStorage, revision, entryFor(next, { preview: next.data.photoInfo.previewUrl }), true);
    return;
  }
  const cached = readPreviewCache(localStorage, revision).find((item) => item.key === next.key);
  if (cached) savePreview(localStorage, revision, cached, true);
  if (cached && next.key === current.key) return;
  const media = await loadMedia(next.data);
  if (!media) return;
  if (token !== generation || localStorage.getItem(REVISION_KEY) !== revision) {
    media.src = '';
    return;
  }
  const pixels = snapshot(media) || (next.preview && { preview: next.preview, color: next.color });
  if (pixels) savePreview(localStorage, revision, entryFor(next, pixels), true);
  if (next.data.video) {
    media.pause();
    media.removeAttribute('src');
    media.load();
  }
}

export function rememberBackground(data, media) {
  const token = ++generation;
  const revision = sourceRevision(localStorage);
  const initial = initialBackground();
  const current = backgroundChoices(localStorage).find((choice) => choice.data.url === data.url) ||
    (initial?.data.url === data.url ? initial : null) ||
    (data.type === 'online' ? { key: `online:${data.url}`, data } : null);
  if (!current) return;
  requestAnimationFrame(() => requestAnimationFrame(() => {
    const work = () => {
      if (token !== generation || localStorage.getItem(REVISION_KEY) !== revision) return;
      const fallback = current.preview || current.data.photoInfo?.previewUrl;
      const pixels = snapshot(media) || (fallback && { preview: fallback, color: current.color });
      if (pixels) savePreview(localStorage, revision, entryFor(current, pixels));
      prepareNext(revision, current, token).catch(() => {});
    };
    if (globalThis.requestIdleCallback) requestIdleCallback(work, { timeout: 1500 });
    else setTimeout(work, 0);
  }));
}
