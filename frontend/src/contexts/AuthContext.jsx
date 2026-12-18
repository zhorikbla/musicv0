import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { loadCurrentUser, loginAccount, registerAccount } from '../api/auth.js';

const TOKEN_KEY = 'musnews-auth-token';
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(token));

  useEffect(() => {
    if (!token) {
      setLoading(false);
      setUser(null);
      return undefined;
    }
    const controller = new AbortController();
    setLoading(true);
    loadCurrentUser(token, controller.signal)
      .then(({ user: currentUser }) => setUser(currentUser))
      .catch((error) => {
        if (error.name !== 'AbortError') {
          localStorage.removeItem(TOKEN_KEY);
          setToken(null);
          setUser(null);
        }
      })
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, [token]);

  const acceptSession = useCallback((session) => {
    localStorage.setItem(TOKEN_KEY, session.token);
    setToken(session.token);
    setUser(session.user);
    return session.user;
  }, []);

  const login = useCallback(async (input) => acceptSession(await loginAccount(input)), [acceptSession]);
  const register = useCallback(async (input) => acceptSession(await registerAccount(input)), [acceptSession]);
  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setUser(null);
  }, []);

  const refreshUser = useCallback(async () => {
    if (!token) return null;
    const result = await loadCurrentUser(token);
    setUser(result.user);
    return result.user;
  }, [token]);

  const value = useMemo(() => ({ token, user, loading, login, register, logout, refreshUser }), [token, user, loading, login, register, logout, refreshUser]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth должен использоваться внутри AuthProvider');
  return context;
}
