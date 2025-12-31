import { createRoot } from 'react-dom/client';

import App from './App';
import ErrorBoundary from './ErrorBoundary';
import variables from './config/variables';

import 'react-toastify/dist/ReactToastify.css';
import './scss/index.scss';

import { getSupportedLanguageCode, initTranslations } from 'lib/translations';

const storedLanguage = localStorage.getItem('language');
const languagecode = getSupportedLanguageCode(storedLanguage, 'en_GB');
variables.language = initTranslations(languagecode);
variables.languagecode = languagecode;
document.documentElement.lang = languagecode.replace('_', '-');

variables.getMessage = (text, optional) =>
  variables.language.getMessage(variables.languagecode, text, optional || {});

const container = document.getElementById('root');
const root = createRoot(container);
root.render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>,
);
