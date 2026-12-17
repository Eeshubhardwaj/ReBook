import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('rebook_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem('rebook_token'));
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('rebook_token')));

  const persistSession = useCallback((nextToken, nextUser) => {
    localStorage.setItem('rebook_token', nextToken);
    localStorage.setItem('rebook_user', JSON.stringify(nextUser));
    setToken(nextToken);
    setUser(nextUser);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('rebook_token');
    localStorage.removeItem('rebook_user');
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    const verifySession = async () => {
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const res = await api.get('/auth/me');
        setUser(res.data.user);
        localStorage.setItem('rebook_user', JSON.stringify(res.data.user));
      } catch {
        logout();
      } finally {
        setLoading(false);
      }
    };

    verifySession();
  }, [token, logout]);

  useEffect(() => {
    const handleUnauthorized = () => logout();
    window.addEventListener('rebook:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('rebook:unauthorized', handleUnauthorized);
  }, [logout]);

  const login = async (credentials) => {
    const res = await api.post('/auth/login', credentials);
    persistSession(res.data.token, res.data.user);
    return res.data;
  };

  const register = async (formData) => {
    const res = await api.post('/auth/register', formData);
    persistSession(res.data.token, res.data.user);
    return res.data;
  };

  const updateStoredUser = useCallback((updatedUser) => {
    setUser(updatedUser);
    localStorage.setItem('rebook_user', JSON.stringify(updatedUser));
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(user && token),
        isAdmin: user?.role === 'admin',
        login,
        register,
        logout,
        updateStoredUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
};
