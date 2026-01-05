import { createRoot } from 'react-dom/client';

import App from './App';
import ErrorBoundary from './ErrorBoundary';
import variables from './config/variables';
import { applyBootSettings } from './utils/settings';

import 'react-toastify/dist/ReactToastify.css';
import './scss/index.scss';

document.documentElement.lang = variables.languagecode.replace('_', '-');

applyBootSettings();

const container = document.getElementById('root');
const root = createRoot(container);
root.render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>,
);
