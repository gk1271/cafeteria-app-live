import { useState, useEffect } from 'react';

const AUTH_KEY = 'cafeteria_admin_auth';
const SESSION_DURATION = 24 * 60 * 60 * 1000; // 24 hours in milliseconds

interface AuthState {
  isAuthenticated: boolean;
  loginTime: number | null;
}

export const useAuth = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    checkAuthStatus();
  }, []);

  const checkAuthStatus = () => {
    try {
      const authData = localStorage.getItem(AUTH_KEY);
      if (authData) {
        const { isAuthenticated: storedAuth, loginTime }: AuthState = JSON.parse(authData);
        const currentTime = Date.now();
        
        // Check if session is still valid (within 24 hours)
        if (storedAuth && loginTime && (currentTime - loginTime) < SESSION_DURATION) {
          setIsAuthenticated(true);
        } else {
          // Session expired, clear auth
          logout();
        }
      }
    } catch (error) {
      console.error('Error checking auth status:', error);
      logout();
    } finally {
      setIsLoading(false);
    }
  };

  const login = () => {
    const authData: AuthState = {
      isAuthenticated: true,
      loginTime: Date.now()
    };
    localStorage.setItem(AUTH_KEY, JSON.stringify(authData));
    setIsAuthenticated(true);
  };

  const logout = () => {
    localStorage.removeItem(AUTH_KEY);
    setIsAuthenticated(false);
  };

  const getRemainingTime = (): number => {
    try {
      const authData = localStorage.getItem(AUTH_KEY);
      if (authData) {
        const { loginTime }: AuthState = JSON.parse(authData);
        if (loginTime) {
          const elapsed = Date.now() - loginTime;
          const remaining = SESSION_DURATION - elapsed;
          return Math.max(0, remaining);
        }
      }
    } catch (error) {
      console.error('Error getting remaining time:', error);
    }
    return 0;
  };

  return {
    isAuthenticated,
    isLoading,
    login,
    logout,
    getRemainingTime
  };
};