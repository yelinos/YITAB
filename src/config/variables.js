import * as constants from 'config/constants';
import { initTranslations } from 'lib/translations';

const DEFAULT_LANGUAGE = 'en_GB';
let languagecode = DEFAULT_LANGUAGE;

try {
  const storedLanguage = localStorage.getItem('language');
  if (storedLanguage) {
    languagecode = storedLanguage;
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
