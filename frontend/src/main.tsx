import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, HashRouter } from 'react-router-dom';
import { AuthProvider } from './auth';
import { PrefsProvider } from './prefs';
import App from './App';
// Leaflet's base styles first, so the site's theme rules override them.
import 'leaflet/dist/leaflet.css';
import './styles.css';

// Static hosting (GitHub Pages) cannot rewrite deep links to index.html, so the
// public build keeps the route after a # instead.
const Router = import.meta.env.VITE_HASH_ROUTER ? HashRouter : BrowserRouter;

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <PrefsProvider>
      <Router>
        <AuthProvider>
          <App />
        </AuthProvider>
      </Router>
    </PrefsProvider>
  </StrictMode>,
);
