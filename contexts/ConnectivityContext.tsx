/**
 * ConnectivityContext
 * Provides app-wide network status and Firestore sync state.
 * Combines browser online/offline events with Firestore snapshot metadata
 * to give components a unified view of connectivity and data freshness.
 */

import React, { createContext, useContext, useState, useEffect, useCallback, useRef, ReactNode } from 'react';

interface ConnectivityContextType {
  /** Whether the browser reports network connectivity */
  isOnline: boolean;
  /** Whether any Firestore listener has unconfirmed writes */
  hasPendingWrites: boolean;
  /** True when device just came online and has pending writes syncing */
  isSyncing: boolean;
  /** Timestamp of the last successful sync (all pending writes cleared) */
  lastSyncedAt: number | null;
  /** Called by Firestore hooks to report pending write status */
  reportPendingWrites: (hasPending: boolean) => void;
}

const ConnectivityContext = createContext<ConnectivityContextType | undefined>(undefined);

interface ConnectivityProviderProps {
  children: ReactNode;
}

export const ConnectivityProvider: React.FC<ConnectivityProviderProps> = ({ children }) => {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [hasPendingWrites, setHasPendingWrites] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(null);
  const wasOfflineRef = useRef(false);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
    };
    const handleOffline = () => {
      setIsOnline(false);
      wasOfflineRef.current = true;
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Track when pending writes clear (sync complete)
  useEffect(() => {
    if (!hasPendingWrites && isOnline && wasOfflineRef.current) {
      setLastSyncedAt(Date.now());
    }
  }, [hasPendingWrites, isOnline]);

  const reportPendingWrites = useCallback((hasPending: boolean) => {
    setHasPendingWrites(hasPending);
  }, []);

  const isSyncing = isOnline && hasPendingWrites;

  const value: ConnectivityContextType = {
    isOnline,
    hasPendingWrites,
    isSyncing,
    lastSyncedAt,
    reportPendingWrites,
  };

  return (
    <ConnectivityContext.Provider value={value}>
      {children}
    </ConnectivityContext.Provider>
  );
};

export const useConnectivity = (): ConnectivityContextType => {
  const context = useContext(ConnectivityContext);
  if (context === undefined) {
    throw new Error('useConnectivity must be used within a ConnectivityProvider');
  }
  return context;
};

export default ConnectivityContext;
