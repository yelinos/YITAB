import * as constants from 'config/constants';
import { getSupportedLanguageCode, initTranslations } from 'lib/translations';

const DEFAULT_LANGUAGE = 'en_GB';
let languagecode = DEFAULT_LANGUAGE;

try {
  const storedLanguage = localStorage.getItem('language');
  if (storedLanguage) {
    const resolvedLanguage = getSupportedLanguageCode(storedLanguage, DEFAULT_LANGUAGE);
    languagecode = resolvedLanguage;
    if (resolvedLanguage !== storedLanguage) {
      localStorage.setItem('language', resolvedLanguage);
    }
  }
} catch {
  // localStorage may be unavailable in some contexts; fall back to default.
}

const language = initTranslations(languagecode);

const variables = {
  language,
  languagecode,
  constants,
};

variables.getMessage = (text, optional) =>
  variables.language.getMessage(variables.languagecode, text, optional || {});

export default variables;
