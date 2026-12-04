import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import type { ReactNode } from 'react';

// Site-wide preferences: interface language (Arabic / English) and colour theme.
// Both are remembered in localStorage and applied to <html> so CSS and the
// browser (text direction, form controls, scrollbars) follow them.
export type Lang = 'ar' | 'en';
export type Theme = 'light' | 'dark';

const LANG_KEY = 'qaryati.lang';
const THEME_KEY = 'qaryati.theme';

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function write(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* storage unavailable: the choice lasts for this visit */
  }
}

let currentLang: Lang = read(LANG_KEY) === 'en' ? 'en' : 'ar';
/** Language for helpers outside React (number and date formatting, API errors). */
export const getLang = () => currentLang;

function initialTheme(): Theme {
  const saved = read(THEME_KEY);
  if (saved === 'dark' || saved === 'light') return saved;
  try {
    return matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light';
  } catch {
    return 'light';
  }
}

interface Prefs {
  lang: Lang;
  theme: Theme;
  setLang: (lang: Lang) => void;
  toggleTheme: () => void;
  /** Picks the Arabic or English version of a UI string. */
  t: (ar: string, en: string) => string;
}

const PrefsContext = createContext<Prefs | null>(null);

export function PrefsProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(currentLang);
  const [theme, setTheme] = useState<Theme>(initialTheme);

  useEffect(() => {
    currentLang = lang;
    const root = document.documentElement;
    root.lang = lang;
    root.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.title =
      lang === 'ar'
        ? 'قريتي — دليل القرى الفلسطينية'
        : 'Qaryati — Palestinian Villages';
  }, [lang]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', theme === 'dark' ? '#17120f' : '#fffaf3');
  }, [theme]);

  const setLang = useCallback((next: Lang) => {
    currentLang = next;
    write(LANG_KEY, next);
    setLangState(next);
  }, []);
  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      write(THEME_KEY, next);
      return next;
    });
  }, []);

  const value = useMemo<Prefs>(
    () => ({
      lang,
      theme,
      setLang,
      toggleTheme,
      t: (ar, en) => (lang === 'ar' ? ar : en),
    }),
    [lang, theme, setLang, toggleTheme],
  );
  return (
    <PrefsContext.Provider value={value}>{children}</PrefsContext.Provider>
  );
}

export function usePrefs() {
  const ctx = useContext(PrefsContext);
  if (!ctx) throw new Error('usePrefs must be used inside PrefsProvider');
  return ctx;
}
