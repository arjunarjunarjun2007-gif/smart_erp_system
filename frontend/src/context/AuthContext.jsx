import React, { createContext, useContext, useState, useEffect } from 'react';
import { authAPI } from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const stored = localStorage.getItem('erp_user');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem('erp_token') || null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Initialize auth check on mount
  useEffect(() => {
    const initAuth = async () => {
      const storedToken = localStorage.getItem('erp_token');
      if (storedToken) {
        try {
          const res = await authAPI.getMe();
          if (res.data.success) {
            setUser(res.data.user);
            localStorage.setItem('erp_user', JSON.stringify(res.data.user));
          }
        } catch (err) {
          console.warn('Session verification failed, clearing auth state:', err.message);
          localStorage.removeItem('erp_token');
          localStorage.removeItem('erp_user');
          setUser(null);
          setToken(null);
        }
      }
      setLoading(false);
    };

    initAuth();
  }, []);

  const login = async (email, password, role) => {
    setError(null);
    try {
      const payload = role ? { email, password, role } : { email, password };
      const res = await authAPI.login(payload);
      if (res.data.success) {
        const { token, user } = res.data;
        localStorage.setItem('erp_token', token);
        localStorage.setItem('erp_user', JSON.stringify(user));
        setToken(token);
        setUser(user);
        return { success: true, user };
      }
      const msg = res.data?.message || 'Login failed. Please check your credentials.';
      setError(msg);
      return { success: false, message: msg };
    } catch (err) {
      const msg = err.response?.data?.message || 'Login failed. Please check your credentials.';
      setError(msg);
      return { success: false, message: msg };
    }
  };

  const demoLogin = async (role) => {
    setError(null);
    try {
      const res = await authAPI.demoLogin(role);
      if (res.data.success) {
        const { token, user } = res.data;
        localStorage.setItem('erp_token', token);
        localStorage.setItem('erp_user', JSON.stringify(user));
        setToken(token);
        setUser(user);
        return { success: true, user };
      }
      const msg = res.data?.message || 'Demo login failed.';
      setError(msg);
      return { success: false, message: msg };
    } catch (err) {
      const msg = err.response?.data?.message || 'Demo login failed.';
      setError(msg);
      return { success: false, message: msg };
    }
  };

  const logout = () => {
    localStorage.removeItem('erp_token');
    localStorage.removeItem('erp_user');
    setToken(null);
    setUser(null);
    window.location.href = '/login';
  };

  const refreshUser = async () => {
    try {
      const res = await authAPI.getMe();
      if (res.data.success) {
        setUser(res.data.user);
        localStorage.setItem('erp_user', JSON.stringify(res.data.user));
        window.dispatchEvent(new CustomEvent('erp:profile-updated', { detail: res.data.user }));
        return res.data.user;
      }
    } catch (err) {
      console.error('Failed to refresh user profile:', err);
    }
  };

  const updateUserLocally = (updatedUser) => {
    if (!updatedUser) return;
    setUser(prev => {
      const merged = { ...prev, ...updatedUser };
      localStorage.setItem('erp_user', JSON.stringify(merged));
      return merged;
    });
    window.dispatchEvent(new CustomEvent('erp:profile-updated', { detail: updatedUser }));
  };

  useEffect(() => {
    const handleProfileEvent = (e) => {
      if (!e.detail) return;
      setUser(prev => {
        if (!prev) return prev;
        if (e.detail.id === prev.id || e.detail._id === prev._id || e.detail.email === prev.email) {
          const merged = { ...prev, ...e.detail };
          try {
            localStorage.setItem('erp_user', JSON.stringify(merged));
          } catch {}
          return merged;
        }
        return prev;
      });
    };
    window.addEventListener('erp:profile-updated', handleProfileEvent);
    return () => window.removeEventListener('erp:profile-updated', handleProfileEvent);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!token && !!user,
        loading,
        error,
        login,
        demoLogin,
        logout,
        refreshUser,
        updateUserLocally,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
