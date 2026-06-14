import defaultSettings from 'utils/data/default_settings.json';
import languages from 'i18n/languages.json';
import { settingsStorage } from './settingsStorage';

/**
 * It sets the default settings for the extension
 */
export function setDefaultSettings() {
  settingsStorage.clear();
  defaultSettings.forEach((element) => settingsStorage.set(element.name, element.value));

  // Languages
  const languageCodes = languages.map(({ value }) => value);
  const browserLanguage =
    (navigator.languages &&
      navigator.languages.find((lang) => lang.replace('-', '_') && languageCodes.includes(lang))) ||
    navigator.language.replace('-', '_');

  if (languageCodes.includes(browserLanguage)) {
    settingsStorage.set('language', browserLanguage);
  } else {
    settingsStorage.set('language', 'en_GB');
  }

  // finally we set this to true so it doesn't run the function on every load
  settingsStorage.set('firstRun', true);
}
