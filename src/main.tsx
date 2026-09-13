import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './ui/App';
import '@fontsource/jetbrains-mono/latin-400.css';
import '@fontsource/jetbrains-mono/latin-600.css';
import './ui/styles.css';
import './ui/interface.css';
import './ui/density.css';
ReactDOM.createRoot(document.getElementById('root')!).render(<React.StrictMode><App /></React.StrictMode>);

