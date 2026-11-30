import React, { createContext, useContext, useState, ReactNode, useCallback } from 'react';

interface AuthModalContextType {
  isOpen: boolean;
  mode: 'login' | 'register';
  returnTo: string | null;
  openAuthModal: (mode?: 'login' | 'register', returnTo?: string) => void;
  closeAuthModal: () => void;
  setMode: (mode: 'login' | 'register') => void;
}

const AuthModalContext = createContext<AuthModalContextType | undefined>(undefined);

interface AuthModalProviderProps {
  children: ReactNode;
}

export function AuthModalProvider({ children }: AuthModalProviderProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [returnTo, setReturnTo] = useState<string | null>(null);

  const openAuthModal = useCallback((newMode: 'login' | 'register' = 'login', returnPath?: string) => {
    setMode(newMode);
    setReturnTo(returnPath || null);
    setIsOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setIsOpen(false);
    setReturnTo(null);
  }, []);

  return (
    <AuthModalContext.Provider value={{ isOpen, mode, returnTo, openAuthModal, closeAuthModal, setMode }}>
      {children}
    </AuthModalContext.Provider>
  );
}

export function useAuthModal() {
  const context = useContext(AuthModalContext);
  if (!context) {
    throw new Error('useAuthModal must be used within an AuthModalProvider');
  }
  return context;
}
