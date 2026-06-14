import { getSupportedLanguageCode, initTranslations } from 'lib/translations';
import { local as localStorage } from 'utils/storage';

const DEFAULT_LANGUAGE = 'en_GB';
let languagecode = DEFAULT_LANGUAGE;

try {
  const storedLanguage = localStorage.get('language');
  if (storedLanguage) {
    const resolvedLanguage = getSupportedLanguageCode(storedLanguage, DEFAULT_LANGUAGE);
    languagecode = resolvedLanguage;
    if (resolvedLanguage !== storedLanguage) {
      localStorage.set('language', resolvedLanguage);
    }
  }
} catch {
  // localStorage may be unavailable in some contexts; fall back to default.
}

const language = initTranslations(languagecode);

const variables = {
  language,
  languagecode,
};

// i18n 消息缓存：项目中有 327 处 getMessage 调用，每次调用都要做 key.split('.').reduce(...)
// 对象遍历。对于无参数的调用（绝大多数），结果是固定的，缓存后可完全跳过查找。
const _msgCache = new Map();
const _MISSING = Symbol('missing');

variables.getMessage = (text, optional) => {
  if (!optional) {
    const cached = _msgCache.get(text);
    if (cached !== undefined) return cached === _MISSING ? undefined : cached;
    const result = variables.language.getMessage(variables.languagecode, text, {});
    _msgCache.set(text, result === undefined ? _MISSING : result);
    return result;
  }
  return variables.language.getMessage(variables.languagecode, text, optional);
};

export default variables;
