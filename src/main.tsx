import './account/sessionBootstrap';
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './ui/App';
import AccountAccess from './account/AccountAccess';
import '@fontsource/jetbrains-mono/latin-400.css';
import '@fontsource/jetbrains-mono/latin-600.css';
import './ui/styles.css';
import './ui/interface.css';
import './ui/density.css';
import './account/account.css';

ReactDOM.createRoot(document.getElementById('root')!).render(<React.StrictMode><><App /><AccountAccess /></></React.StrictMode>);

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => void navigator.serviceWorker.register('/sw.js').catch(() => undefined), { once: true });
}

