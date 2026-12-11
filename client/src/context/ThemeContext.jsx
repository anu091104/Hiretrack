import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const THEME_KEY = 'hiretrack-theme';
const ThemeContext = createContext(null);

// The inline script in index.html already set data-theme; we start from that value.
const initialTheme = () => document.documentElement.dataset.theme || 'dark';

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(initialTheme);

  // Whenever the theme changes: update <html data-theme="..."> (CSS reads it) and remember the choice.
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      /* storage can be unavailable (private mode); the theme still works for this visit */
    }
  }, [theme]);

  const toggleTheme = useCallback(() => setTheme((t) => (t === 'dark' ? 'light' : 'dark')), []);
  const value = useMemo(() => ({ theme, toggleTheme }), [theme, toggleTheme]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider');
  return ctx;
}
