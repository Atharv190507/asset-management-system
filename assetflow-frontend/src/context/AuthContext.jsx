import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  apiRequest,
  clearSession,
  getStoredToken,
  getStoredUser,
  saveSession,
  setUnauthorizedHandler,
} from '../lib/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => getStoredToken());
  const [user, setUser] = useState(() => getStoredUser());
  const [checking, setChecking] = useState(() => Boolean(getStoredToken()));

  const logout = useCallback(() => {
    clearSession();
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(logout);
    return () => setUnauthorizedHandler(null);
  }, [logout]);

  // Verify token and refresh live DB role from Spring Boot 4 /api/v1/auth/me
  useEffect(() => {
    if (!token) {
      setChecking(false);
      return;
    }
    let active = true;
    apiRequest('/auth/me')
      .then((me) => {
        if (!active) return;
        const fresh = { name: me.name, email: me.email, role: me.role };
        setUser(fresh);
        localStorage.setItem('assetflow_user', JSON.stringify(fresh));
      })
      .catch(() => {
        if (active) {
          clearSession();
          setToken(null);
          setUser(null);
        }
      })
      .finally(() => {
        if (active) setChecking(false);
      });
    return () => {
      active = false;
    };
  }, [token]);

  const login = useCallback(async (email, password) => {
    const data = await apiRequest('/auth/login', {
      method: 'POST',
      body: { email, password },
    });
    saveSession(data);
    setToken(data.token);
    setUser({ name: data.name, email: data.email, role: data.role });
    return data;
  }, []);

  const role = user?.role || null;
  const isAdmin = role === 'ADMIN';
  const isStaffOrAdmin = role === 'ADMIN' || role === 'IT_STAFF';

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        role,
        isAdmin,
        isStaffOrAdmin,
        isAuthenticated: Boolean(token && user),
        checking,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
