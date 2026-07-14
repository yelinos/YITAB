import defaultSettings from '../data/default_settings.json';
import languages from '../../i18n/languages.json';

const supportedLanguages = languages.map(({ value }) => value);

export function resolveDefaultLanguage(browserLanguages = []) {
  const candidates = Array.isArray(browserLanguages) ? browserLanguages : [browserLanguages];
  for (const candidate of candidates) {
    const normalized = typeof candidate === 'string' ? candidate.replace('-', '_') : '';
    if (supportedLanguages.includes(normalized)) return normalized;
  }
  return 'en_GB';
}

export function buildDefaultEntries(browserLanguages = []) {
  return [
    ...defaultSettings.map(({ name, value }) => [name, String(value)]),
    ['language', resolveDefaultLanguage(browserLanguages)],
  ];
}

export function findMissingDefaultEntries(currentSettings, browserLanguages = []) {
  return buildDefaultEntries(browserLanguages).filter(
    ([key]) => currentSettings[key] === null || currentSettings[key] === undefined,
  );
}
