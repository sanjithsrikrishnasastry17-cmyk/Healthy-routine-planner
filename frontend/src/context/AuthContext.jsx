import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import * as authService from '../services/authService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    authService.me().then((u) => alive && setUser(u)).catch(() => alive && setUser(null)).finally(() => alive && setLoading(false));
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    const onUnauthorized = () => setUser(null);
    window.addEventListener('hr:unauthorized', onUnauthorized);
    return () => window.removeEventListener('hr:unauthorized', onUnauthorized);
  }, []);

  const login = useCallback(async (body) => { const u = await authService.login(body); setUser(u); return u; }, []);
  const register = useCallback(async (body) => { const u = await authService.register(body); setUser(u); return u; }, []);
  const logout = useCallback(async () => { try { await authService.logout(); } finally { setUser(null); } }, []);
  const saveProfile = useCallback(async (body) => { const u = await authService.updateProfile(body); setUser(u); return u; }, []);

  const value = useMemo(() => ({ user, loading, login, register, logout, saveProfile }), [user, loading, login, register, logout, saveProfile]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
export const useAuth = () => useContext(AuthContext);
