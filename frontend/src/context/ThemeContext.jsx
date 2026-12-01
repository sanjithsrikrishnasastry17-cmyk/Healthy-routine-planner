import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from './AuthContext';

const ThemeContext = createContext(null);
const KEY = 'hr-theme'; // harmless UI preference only

const readStored = () => { try { return localStorage.getItem(KEY) === 'dark' ? 'dark' : 'light'; } catch { return 'light'; } };

export function ThemeProvider({ children }) {
  const { user, saveProfile } = useAuth();
  const [theme, setThemeState] = useState(readStored);

  const apply = useCallback((t) => {
    document.documentElement.classList.toggle('dark', t === 'dark');
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t === 'dark' ? '#0c1511' : '#1f5c45');
    try { localStorage.setItem(KEY, t); } catch { /* ignore */ }
  }, []);

  useEffect(() => { apply(theme); }, [theme, apply]);

  // adopt the saved account preference after sign-in
  const accountTheme = user?.preferences?.theme;
  useEffect(() => { if (accountTheme) setThemeState(accountTheme); }, [accountTheme]);

  const setTheme = useCallback((t) => {
    setThemeState(t);
    if (user && user.preferences?.theme !== t) saveProfile({ preferences: { theme: t } }).catch(() => {});
  }, [user, saveProfile]);

  const value = useMemo(() => ({ theme, setTheme, toggle: () => setTheme(theme === 'dark' ? 'light' : 'dark') }), [theme, setTheme]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
export const useTheme = () => useContext(ThemeContext);
