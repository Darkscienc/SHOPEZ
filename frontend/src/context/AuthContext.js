import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authApi } from '../api/services';

const AuthContext = createContext(null);

function persistSession(token, user) {
  localStorage.setItem('sfs_token', token);
  localStorage.setItem('sfs_user', JSON.stringify(user));
}

function clearSession() {
  localStorage.removeItem('sfs_token');
  localStorage.removeItem('sfs_user');
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(localStorage.getItem('sfs_token') || '');
  const [user, setUser] = useState(() => {
    try {
      const raw = localStorage.getItem('sfs_user');
      return raw ? JSON.parse(raw) : null;
    } catch (err) {
      return null;
    }
  });
  const [loadingAuth, setLoadingAuth] = useState(Boolean(token));

  const logout = useCallback(() => {
    clearSession();
    setToken('');
    setUser(null);
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!token) {
      setLoadingAuth(false);
      return null;
    }

    try {
      const response = await authApi.me();
      const me = response.data.user;
      setUser(me);
      persistSession(token, me);
      return me;
    } catch (err) {
      logout();
      return null;
    } finally {
      setLoadingAuth(false);
    }
  }, [token, logout]);

  useEffect(() => {
    refreshProfile();
  }, [refreshProfile]);

  const login = useCallback(async (payload) => {
    const response = await authApi.login(payload);
    const nextToken = response.data.token;
    const nextUser = response.data.user;
    setToken(nextToken);
    setUser(nextUser);
    persistSession(nextToken, nextUser);
    return response.data;
  }, []);

  const adminLogin = useCallback(async (payload) => {
    const response = await authApi.adminLogin(payload);
    const nextToken = response.data.token;
    const nextUser = response.data.user;
    setToken(nextToken);
    setUser(nextUser);
    persistSession(nextToken, nextUser);
    return response.data;
  }, []);

  const register = useCallback(async (payload) => {
    const response = await authApi.register(payload);
    const nextToken = response.data.token;
    const nextUser = response.data.user;
    setToken(nextToken);
    setUser(nextUser);
    persistSession(nextToken, nextUser);
    return response.data;
  }, []);

  const value = useMemo(() => ({
    token,
    user,
    isAuthenticated: Boolean(token),
    isAdmin: user?.role === 'admin',
    loadingAuth,
    login,
    adminLogin,
    register,
    logout,
    refreshProfile
  }), [token, user, loadingAuth, login, adminLogin, register, logout, refreshProfile]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider');
  }

  return context;
}

