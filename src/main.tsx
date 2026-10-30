import React from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { SettingsApp } from './SettingsApp';
import './styles.css';

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    {new URLSearchParams(window.location.search).get('page') === 'settings' ? <SettingsApp /> : <App />}
  </React.StrictMode>,
);
