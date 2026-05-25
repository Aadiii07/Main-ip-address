import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authMe, authLogin, authRegister, authLogout, getApiError } from '../services/api';
import { clearGuestSearchCount } from '../utils/guestSearch';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const data = await authMe();
      setUser(data?.user ?? null);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = async (email, password) => {
    try {
      const data = await authLogin({ email, password });
      setUser(data?.user ?? null);
      clearGuestSearchCount();
      return data;
    } catch (error) {
      throw new Error(getApiError(error, 'Login failed'));
    }
  };

  const register = async (name, email, password) => {
    try {
      const data = await authRegister({ name, email, password });
      setUser(data?.user ?? null);
      clearGuestSearchCount();
      return data;
    } catch (error) {
      throw new Error(getApiError(error, 'Registration failed'));
    }
  };

  const logout = async () => {
    await authLogout();
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        logout,
        refreshUser,
        isAuthenticated: !!user,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
