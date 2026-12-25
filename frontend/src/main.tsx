import React from 'react';
import ReactDOM from 'react-dom/client';
import i18n from './services/i18n';
import App from './App';
import './index.css';

// Keep the loading screen in the last saved theme until the profile loads.
document.documentElement.lang = i18n.language;
document.documentElement.dataset.theme = sessionStorage.getItem('finance-report-theme') ?? 'light';

ReactDOM.createRoot(
  document.getElementById('root')!
).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
