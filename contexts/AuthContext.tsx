import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { signIn, signOut, onAuthChange, changePassword, type AuthUser, type AuthResult } from '../services/firebase';

interface AuthContextType {
  user: AuthUser | null;
  isLoading: boolean;
  error: string | null;
  login: (email: string, password: string) => Promise<AuthResult>;
  logout: () => Promise<void>;
  clearError: () => void;
  changeUserPassword: (currentPassword: string, newPassword: string) => Promise<AuthResult>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Subscribe to auth state changes on mount
  useEffect(() => {
    const unsubscribe = onAuthChange((authUser) => {
      setUser(authUser);
      setIsLoading(false);
    });

    // Cleanup subscription on unmount
    return () => unsubscribe();
  }, []);

  const login = async (email: string, password: string): Promise<AuthResult> => {
    setError(null);
    setIsLoading(true);

    const result = await signIn(email, password);

    if (result.success && result.user) {
      setUser(result.user);
    } else if (result.error) {
      setError(result.error);
    }

    setIsLoading(false);
    return result;
  };

  const logout = async (): Promise<void> => {
    setIsLoading(true);
    setError(null);
    try {
      await signOut();
      setUser(null);
    } catch (err) {
      // Even if signOut fails (e.g., network issue), clear local state
      // to prevent user from being stuck in a logged-in state
      console.warn('Logout error:', err);
      setUser(null);
      setError('Logout completed locally. Some server cleanup may be pending.');
    } finally {
      setIsLoading(false);
    }
  };

  const clearError = () => {
    setError(null);
  };

  const changeUserPassword = async (currentPassword: string, newPassword: string): Promise<AuthResult> => {
    setError(null);
    const result = await changePassword(currentPassword, newPassword);
    if (!result.success && result.error) {
      setError(result.error);
    }
    return result;
  };

  const value: AuthContextType = {
    user,
    isLoading,
    error,
    login,
    logout,
    clearError,
    changeUserPassword,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export default AuthContext;
