import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import api from '../services/api';
import AuthContext from './AuthContext.js';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem('estatehub-token')));
  const sessionVersion = useRef(0);

  const clearSession = useCallback(() => {
    sessionVersion.current += 1;
    localStorage.removeItem('estatehub-token');
    setUser(null);
    setLoading(false);
  }, []);

  const refreshUser = useCallback(async () => {
    const token = localStorage.getItem('estatehub-token');
    if (!token) {
      setLoading(false);
      return null;
    }
    const requestVersion = sessionVersion.current;
    try {
      const { data } = await api.get('/auth/me');
      if (requestVersion === sessionVersion.current) setUser(data);
      return data;
    } catch (error) {
      if (requestVersion === sessionVersion.current) clearSession();
      throw error;
    } finally {
      if (requestVersion === sessionVersion.current) setLoading(false);
    }
  }, [clearSession]);

  useEffect(() => {
    if (!localStorage.getItem('estatehub-token')) return undefined;
    const requestVersion = sessionVersion.current;
    let active = true;
    api.get('/auth/me')
      .then(({ data }) => {
        if (active && requestVersion === sessionVersion.current) setUser(data);
      })
      .catch(() => {
        if (active && requestVersion === sessionVersion.current) {
          localStorage.removeItem('estatehub-token');
          setUser(null);
        }
      })
      .finally(() => {
        if (active && requestVersion === sessionVersion.current) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const signIn = useCallback(async (credentials) => {
    const { data } = await api.post('/auth/login', credentials);
    sessionVersion.current += 1;
    localStorage.setItem('estatehub-token', data.token);
    setUser(data);
    setLoading(false);
    return data;
  }, []);

  const register = useCallback(async (details) => {
    const { data } = await api.post('/auth/register', details);
    sessionVersion.current += 1;
    localStorage.setItem('estatehub-token', data.token);
    setUser(data);
    setLoading(false);
    return data;
  }, []);

  const signOut = useCallback(() => {
    clearSession();
  }, [clearSession]);

  const value = useMemo(
    () => ({ user, loading, signIn, register, signOut, refreshUser }),
    [user, loading, signIn, register, signOut, refreshUser],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
