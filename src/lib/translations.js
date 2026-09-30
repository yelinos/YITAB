import I18n from '@eartharoid/i18n';

import * as en_GB from 'translations/en_GB.json';
import * as zh_CN from 'translations/zh_CN.json';

const translations = {
  en_GB,
  zh_CN,
};

const supportedLanguageCodes = Object.keys(translations);

export function getSupportedLanguageCode(locale, fallback = 'en_GB') {
  if (typeof locale !== 'string' || !locale) return fallback;

  // 精确匹配:zh-CN/en-GB 等标准 BCP 47 标签
  const normalized = locale.replace(/-/g, '_');
  if (supportedLanguageCodes.includes(normalized)) return normalized;

  // 主语言子标签回退:navigator.language 返回 'zh'、'zh-Hans-CN'、'zh-TW'
  // 时按主语言映射到项目支持的中文;en 系统同样处理
  const primary = normalized.split('_')[0].toLowerCase();
  const primaryMapping = { zh: 'zh_CN', en: 'en_GB' };
  return primaryMapping[primary] ?? fallback;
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
