import I18n from '@eartharoid/i18n';

import * as en_GB from 'translations/en_GB.json';
import * as zh_CN from 'translations/zh_CN.json';

const translations = {
  en_GB,
  zh_CN,
};

const supportedLanguageCodes = Object.keys(translations);

export function getSupportedLanguageCode(locale, fallback = 'en_GB') {
  const normalizedLocale = typeof locale === 'string' ? locale.replace('-', '_') : locale;
  return supportedLanguageCodes.includes(normalizedLocale) ? normalizedLocale : fallback;
}

/**
 * Initialise the i18n object.
 * The i18n object is then returned.
 * @param locale _ The locale to use.
 * @returns The i18n object.
 */
export function initTranslations(locale) {
  const resolvedLocale = getSupportedLanguageCode(locale);
  const i18n = new I18n(resolvedLocale, translations);
  return i18n;
}

export { translations, supportedLanguageCodes };
