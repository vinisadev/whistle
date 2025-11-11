'use client';

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { apiClient, type User, type LoginDto, type RegisterDto } from '@/lib/api';
import { useRouter } from 'next/navigation';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (credentials: LoginDto) => Promise<void>;
  register: (data: RegisterDto) => Promise<void>;
  logout: () => void;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    // Check if user is already logged in
    const storedUser = apiClient.getUser();
    const token = apiClient.isAuthenticated();

    if (token && storedUser) {
      setUser(storedUser);
      // Refresh profile to ensure latest fields (e.g., mobile) are present
      apiClient.getProfile()
        .then((profile) => {
          apiClient.setUser(profile);
          setUser(profile);
        })
        .catch(() => {
          apiClient.logout();
          setUser(null);
        });
    }
    setLoading(false);
  }, []);

  const login = async (credentials: LoginDto) => {
    try {
      const response = await apiClient.login(credentials);
      apiClient.setToken(response.access_token);
      apiClient.setUser(response.user);
      setUser(response.user);
      router.push('/dashboard');
    } catch (error) {
      throw error;
    }
  };

  const register = async (data: RegisterDto) => {
    try {
      const response = await apiClient.register(data);
      apiClient.setToken(response.access_token);
      apiClient.setUser(response.user);
      setUser(response.user);
      router.push('/dashboard');
    } catch (error) {
      throw error;
    }
  };

  const logout = () => {
    apiClient.logout();
    setUser(null);
    router.push('/login');
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        logout,
        isAuthenticated: !!user,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

