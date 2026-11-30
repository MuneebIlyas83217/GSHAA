import React, { createContext, useContext, useEffect, useState } from 'react';
import { apiFetch, getToken, setToken } from '../utils/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [company, setCompany] = useState(null);
  const [loading, setLoading] = useState(true);

  async function refreshMe() {
    if (!getToken()) {
      setUser(null);
      setCompany(null);
      setLoading(false);
      return;
    }
    try {
      const data = await apiFetch('/auth/me');
      setUser(data.user);
      setCompany(data.company);
    } catch {
      setToken(null);
      setUser(null);
      setCompany(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refreshMe();
  }, []);

  function loginSuccess(token, userData) {
    setToken(token);
    setUser(userData);
    refreshMe();
  }

  function logout() {
    setToken(null);
    setUser(null);
    setCompany(null);
  }

  async function toggleShortlist(companyId) {
    if (!user) return false;
    const data = await apiFetch(`/auth/shortlist/${companyId}`, { method: 'POST' });
    setUser((prev) => ({ ...prev, shortlist: data.shortlist }));
    return true;
  }

  return (
    <AuthContext.Provider value={{ user, company, loading, loginSuccess, logout, refreshMe, toggleShortlist }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
