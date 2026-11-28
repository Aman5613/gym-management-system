import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { getMe } from '../apis/authApi';

const AuthContext = createContext(null);

export const getRoleHomePath = (role) => {
  switch (role) {
    case 'admin':
      return '/admin';
    case 'staff':
      return '/staff';
    case 'trainer':
      return '/trainer';
    case 'member':
    default:
      return '/member';
  }
};

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('token'));
  const [user, setUser] = useState(null);
  const [wallet, setWallet] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem('token')));

  const logout = useCallback(() => {
    localStorage.removeItem('token');
    setToken(null);
    setUser(null);
    setWallet(null);
  }, []);

  const refreshUser = useCallback(async () => {
    const storedToken = localStorage.getItem('token');
    if (!storedToken) {
      setLoading(false);
      return null;
    }

    try {
      const data = await getMe();
      setUser(data.user);
      setWallet(data.wallet || { balance: 0, lockedBalance: 0 });
      return data.user;
    } catch {
      logout();
      return null;
    } finally {
      setLoading(false);
    }
  }, [logout]);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = useCallback((authData) => {
    if (authData?.token) {
      localStorage.setItem('token', authData.token);
      setToken(authData.token);
    }
    if (authData?.user) {
      setUser(authData.user);
    }
    if (authData?.wallet) {
      setWallet(authData.wallet);
    }
    setLoading(false);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        wallet,
        token,
        loading,
        login,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
