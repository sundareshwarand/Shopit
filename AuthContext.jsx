import { createContext, useContext, useState, useEffect } from 'react';
import { api } from '../api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [role, setRole] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('shopit_token');
    const savedRole = localStorage.getItem('shopit_role');
    if (token) {
      api.getMe()
        .then((data) => {
          setUser(data.user);
          setRole(data.role);
        })
        .catch(() => {
          localStorage.removeItem('shopit_token');
          localStorage.removeItem('shopit_role');
        })
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  const login = async (email, password) => {
    const data = await api.login({ email, password });
    localStorage.setItem('shopit_token', data.access_token);
    localStorage.setItem('shopit_role', data.role);
    setRole(data.role);

    // Fetch full user profile
    const profile = await api.getMe();
    setUser(profile.user);
    return data;
  };

  const register = async (name, email, password, address) => {
    const data = await api.register({ name, email, password, address });
    localStorage.setItem('shopit_token', data.access_token);
    localStorage.setItem('shopit_role', data.role);
    setRole(data.role);

    const profile = await api.getMe();
    setUser(profile.user);
    return data;
  };

  const logout = () => {
    localStorage.removeItem('shopit_token');
    localStorage.removeItem('shopit_role');
    setUser(null);
    setRole(null);
  };

  const refreshUser = async () => {
    try {
      const profile = await api.getMe();
      setUser(profile.user);
      setRole(profile.role);
    } catch (e) {
      // ignore
    }
  };

  return (
    <AuthContext.Provider value={{ user, role, loading, login, register, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be inside AuthProvider');
  return ctx;
}
