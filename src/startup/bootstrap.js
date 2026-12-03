import { selectBackground } from './model';
import { imageAppearance } from './appearance';
import { consumePreparedKey } from './cache';

const storage = {
  getItem(key) { try { return localStorage.getItem(key); } catch { return null; } },
  setItem(key, value) { try { localStorage.setItem(key, value); } catch { } },
};

const root = document.documentElement;
const theme = storage.getItem('theme');
const dark = theme === 'dark' || (theme !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches);
root.classList.toggle('dark', dark);
root.classList.toggle('light', !dark);
const scheme = document.querySelector('meta[name="color-scheme"]');
if (scheme) scheme.content = dark ? 'dark' : 'light';

const selected = selectBackground(storage);
if (selected) {
  consumePreparedKey(storage, selected.revision, selected.key);
  const { filter, brightness } = imageAppearance((key) => storage.getItem(key), dark);
  const surface = selected.data.style?.replace(/^background\s*:/, '').replace(/;\s*$/, '');
  root.style.setProperty('--startup-surface', selected.preview ? `url(${JSON.stringify(selected.preview)})` : surface || 'none');
  const color = selected.color || (surface && !surface.includes('gradient(') ? surface : null);
  root.style.setProperty('--startup-color', color || (dark ? '#101719' : '#e4eeeb'));
  const light = selected.data.video ? brightness * brightness : brightness;
  root.style.setProperty('--startup-filter', `${filter === 'none' ? '' : filter} brightness(${light})`);

  selected.previewReady = selected.preview ? new Promise((resolve) => {
    const image = new Image();
    image.decoding = 'async';
    image.fetchPriority = 'high';
    image.onload = () => { if (!image.decode) resolve(true); };
    image.onerror = () => resolve(false);
    image.src = selected.preview;
    if (image.decode) image.decode().then(() => resolve(true), () => resolve(image.naturalWidth > 0));
  }) : Promise.resolve(Boolean(surface));
  selected.previewReady.then((ready) => {
    if (!ready) root.style.setProperty('--startup-layer-display', 'none');
  });
  globalThis.__YITAB_STARTUP__ = selected;
  if (!selected.preview && !surface) root.removeAttribute('data-startup-pending');
} else {
  root.removeAttribute('data-startup-pending');
}
