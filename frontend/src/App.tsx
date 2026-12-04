import { Suspense, lazy, useEffect, useState } from 'react';
import { NavLink, Route, Routes, Link, useLocation } from 'react-router-dom';
import { useAuth } from './auth';
import { usePrefs } from './prefs';
import { L, ROLE_LABEL } from './labels';
import { onServerWaiting } from './api/client';
import { Loading } from './components/ui';
import VillagesPage from './pages/VillagesPage';
import LoginPage from './pages/LoginPage';
import StatsPage from './pages/StatsPage';

// Pages with the map (Leaflet) or the bundled seed load on first visit.
const VillagePage = lazy(() => import('./pages/VillagePage'));
const VillageFormPage = lazy(() => import('./pages/VillageFormPage'));
const MapPage = lazy(() => import('./pages/MapPage'));
const AdminPage = lazy(() => import('./pages/AdminPage'));

export default function App() {
  const { user, logout, can } = useAuth();
  const { t, lang, setLang, theme, toggleTheme } = usePrefs();
  const [menuOpen, setMenuOpen] = useState(false);
  const [waking, setWaking] = useState(false);
  const location = useLocation();

  useEffect(() => onServerWaiting(setWaking), []);
  useEffect(() => {
    setMenuOpen(false);
    window.scrollTo({ top: 0 });
  }, [location.pathname]);

  const wide = location.pathname === '/map';

  return (
    <>
      <a className="skip" href="#main">
        {t('انتقل إلى المحتوى', 'Skip to content')}
      </a>
      <header className="topbar">
        <div className="container topbar-inner">
          <Link
            to="/"
            className="brand"
            aria-label={t('قريتي — الرئيسية', 'Qaryati — home')}
          >
            <Logo />
            <span className="brand-text">{t('قريتي', 'Qaryati')}</span>
          </Link>
          <button
            className="icon-btn menu-btn"
            aria-expanded={menuOpen}
            aria-controls="site-nav"
            aria-label={t('القائمة', 'Menu')}
            onClick={() => setMenuOpen((o) => !o)}
          >
            <span className={`burger ${menuOpen ? 'open' : ''}`} aria-hidden />
          </button>
          <div id="site-nav" className={`nav-wrap ${menuOpen ? 'open' : ''}`}>
            <nav className="nav">
              <NavLink to="/" end>
                {t('القرى', 'Villages')}
              </NavLink>
              <NavLink to="/map">{t('الخريطة', 'Map')}</NavLink>
              <NavLink to="/stats">{t('إحصائيات', 'Statistics')}</NavLink>
              {can('EDITOR', 'ADMIN') && (
                <NavLink to="/villages/new">
                  + {t('قرية جديدة', 'New village')}
                </NavLink>
              )}
              {can('ADMIN') && (
                <NavLink to="/admin">{t('الإدارة', 'Admin')}</NavLink>
              )}
            </nav>
            <div className="toolbar">
              <button
                className="pill-toggle"
                onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}
                aria-label={t('Switch to English', 'التبديل إلى العربية')}
                lang={lang === 'ar' ? 'en' : 'ar'}
              >
                {lang === 'ar' ? 'EN' : 'ع'}
              </button>
              <button
                className="icon-btn"
                onClick={toggleTheme}
                aria-label={
                  theme === 'dark'
                    ? t('الوضع الفاتح', 'Light mode')
                    : t('الوضع الداكن', 'Dark mode')
                }
                title={
                  theme === 'dark'
                    ? t('الوضع الفاتح', 'Light mode')
                    : t('الوضع الداكن', 'Dark mode')
                }
              >
                {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
              </button>
              <div className="account">
                {user ? (
                  <>
                    <span className="who" title={user.email}>
                      <span className="avatar" aria-hidden>
                        {user.email[0]?.toUpperCase()}
                      </span>
                      <b>{L(ROLE_LABEL[user.role])}</b>
                    </span>
                    <button className="link" onClick={() => void logout()}>
                      {t('خروج', 'Sign out')}
                    </button>
                  </>
                ) : (
                  <NavLink to="/login" className="signin">
                    {t('دخول', 'Sign in')}
                  </NavLink>
                )}
              </div>
            </div>
          </div>
        </div>
      </header>
      {waking && (
        <div className="waking" role="status">
          <span className="spinner" aria-hidden />
          {t(
            'الخادم يستيقظ… الاستضافة المجانية تنام عند عدم الاستخدام، وأول طلب قد يأخذ حتى دقيقة.',
            'Waking the server… free hosting sleeps when idle, so the first request can take up to a minute.',
          )}
        </div>
      )}
      <main id="main" className={wide ? 'container-wide' : 'container'}>
        <Suspense fallback={<Loading />}>
          <Routes>
            <Route path="/" element={<VillagesPage />} />
            <Route path="/villages/new" element={<VillageFormPage />} />
            <Route path="/villages/:id" element={<VillagePage />} />
            <Route path="/villages/:id/edit" element={<VillageFormPage />} />
            <Route path="/map" element={<MapPage />} />
            <Route path="/stats" element={<StatsPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/admin" element={<AdminPage />} />
            <Route
              path="*"
              element={
                <p className="empty">
                  {t('الصفحة غير موجودة.', 'Page not found.')}
                </p>
              }
            />
          </Routes>
        </Suspense>
      </main>
      <footer className="footer">
        <div className="container footer-inner">
          <b className="footer-brand">{t('قريتي', 'Qaryati')}</b>
          <p className="muted">
            {t(
              'ذاكرة القرى الفلسطينية، وكل معلومة بمصدرها.',
              'A memory of Palestinian villages — every fact with its source.',
            )}
          </p>
        </div>
      </footer>
    </>
  );
}

/** Brand mark: a cross-stitch motif drawn in SVG. */
function Logo() {
  return (
    <svg className="logo" viewBox="0 0 32 32" aria-hidden>
      <rect x="1" y="1" width="30" height="30" rx="9" fill="var(--clay)" />
      <g fill="var(--on-clay)">
        <path d="M16 6l3 3-3 3-3-3zM16 20l3 3-3 3-3-3zM6 16l3-3 3 3-3 3zM20 16l3-3 3 3-3 3z" />
        <path d="M16 13l3 3-3 3-3-3z" opacity=".65" />
      </g>
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden>
      <path
        d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function SunIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden>
      <circle
        cx="12"
        cy="12"
        r="4.2"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <path
        d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}
