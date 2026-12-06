import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../api/axios';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('sahulat_token'));
  const [user, setUser] = useState(null);
  const [providerProfile, setProviderProfile] = useState(null);
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('sahulat_token')));

  const refreshProfile = useCallback(async () => {
    const activeToken = localStorage.getItem('sahulat_token');
    if (!activeToken) {
      setUser(null);
      setProviderProfile(null);
      setLoading(false);
      return;
    }
    try {
      const { data } = await api.get('/auth/me');
      setUser(data.user);
      setProviderProfile(data.providerProfile || null);
    } catch {
      localStorage.removeItem('sahulat_token');
      setToken(null);
      setUser(null);
      setProviderProfile(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshProfile();
  }, [refreshProfile]);

  const login = async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    localStorage.setItem('sahulat_token', data.token);
    setToken(data.token);
    setUser(data.user);
    setProviderProfile(data.providerProfile || null);
    return data;
  };

  const register = async (payload) => {
    const { data } = await api.post('/auth/register', payload);
    localStorage.setItem('sahulat_token', data.token);
    setToken(data.token);
    setUser(data.user);
    setProviderProfile(data.providerProfile || null);
    return data;
  };

  const logout = () => {
    localStorage.removeItem('sahulat_token');
    setToken(null);
    setUser(null);
    setProviderProfile(null);
  };

  const updateWalletBalance = (newBalance) => {
    setUser((prev) => (prev ? { ...prev, walletBalance: newBalance } : prev));
  };

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        providerProfile,
        loading,
        login,
        register,
        logout,
        refreshProfile,
        setProviderProfile,
        updateWalletBalance,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
