import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { api } from '../services/api';
import type { UserResponse, Token } from '../types';

interface AuthContextType {
  user: UserResponse | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, fullName: string) => Promise<void>;
  loginWithGoogle: (credential: string) => Promise<void>;
  sendOtp: (email: string, fullName?: string) => Promise<void>;
  verifyOtp: (email: string, otpCode: string, fullName?: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

function storeTokens(data: Token) {
  localStorage.setItem('access_token', data.access_token);
  localStorage.setItem('refresh_token', data.refresh_token);
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('access_token');
    if (token) {
      api.get<UserResponse>('/auth/me')
        .then(setUser)
        .catch(() => {
          localStorage.removeItem('access_token');
          localStorage.removeItem('refresh_token');
        })
        .finally(() => setIsLoading(false));
    } else {
      setIsLoading(false);
    }
  }, []);

  const login = async (email: string, password: string) => {
    const data = await api.post<Token>('/auth/login', { email, password });
    storeTokens(data);
    const me = await api.get<UserResponse>('/auth/me');
    setUser(me);
  };

  const register = async (email: string, password: string, fullName: string) => {
    const data = await api.post<Token>('/auth/register', {
      email,
      password,
      full_name: fullName,
    });
    storeTokens(data);
    const me = await api.get<UserResponse>('/auth/me');
    setUser(me);
  };

  const loginWithGoogle = async (credential: string) => {
    const data = await api.auth.google(credential);
    storeTokens(data);
    const me = await api.get<UserResponse>('/auth/me');
    setUser(me);
  };

  const sendOtp = async (email: string, fullName?: string) => {
    await api.auth.sendOtp(email, fullName);
  };

  const verifyOtp = async (email: string, otpCode: string, fullName?: string) => {
    const data = await api.auth.verifyOtp(email, otpCode, fullName);
    storeTokens(data);
    const me = await api.get<UserResponse>('/auth/me');
    setUser(me);
  };

  const logout = () => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, login, register, loginWithGoogle, sendOtp, verifyOtp, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
