import React, { useEffect, useState } from 'react';
import { apiFetch, getToken, setToken } from '../utils/api';
import { AuthContext } from './useAuth';

const GUEST_SHORTLIST_KEY = 'gsha_guest_shortlist';

function readGuestShortlist() {
  try {
    const raw = localStorage.getItem(GUEST_SHORTLIST_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [company, setCompany] = useState(null);
  const [guestShortlist, setGuestShortlist] = useState(readGuestShortlist);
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
    const idStr = String(companyId);
    if (!user) {
      setGuestShortlist((prev) => {
        const exists = prev.some((id) => String(id) === idStr);
        const next = exists ? prev.filter((id) => String(id) !== idStr) : [...prev, idStr];
        localStorage.setItem(GUEST_SHORTLIST_KEY, JSON.stringify(next));
        return next;
      });
      return true;
    }
    const data = await apiFetch(`/auth/shortlist/${companyId}`, { method: 'POST' });
    setUser((prev) => ({ ...prev, shortlist: data.shortlist }));
    return true;
  }

  const shortlist = user ? (user.shortlist || []) : guestShortlist;

  return (
    <AuthContext.Provider value={{ user, company, shortlist, loading, loginSuccess, logout, refreshMe, toggleShortlist }}>
      {children}
    </AuthContext.Provider>
  );
}
