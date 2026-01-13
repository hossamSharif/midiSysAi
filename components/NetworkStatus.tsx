/**
 * NetworkStatus Component
 * FR-011: Offline capability indicator
 * T072: Network connectivity detection and offline indicator
 */

import React, { useState, useEffect } from 'react';
import { Wifi, WifiOff } from 'lucide-react';

interface NetworkStatusProps {
  t: (key: string) => string;
  isRTL: boolean;
}

const NetworkStatus: React.FC<NetworkStatusProps> = ({ t, isRTL }) => {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [showBanner, setShowBanner] = useState(false);
  const [wasOffline, setWasOffline] = useState(false);

  useEffect(() => {
    let timeoutId: ReturnType<typeof setTimeout> | null = null;

    const handleOnline = () => {
      setIsOnline(true);
      if (wasOffline) {
        setShowBanner(true);
        // Hide the "back online" message after 3 seconds
        timeoutId = setTimeout(() => setShowBanner(false), 3000);
      }
    };

    const handleOffline = () => {
      setIsOnline(false);
      setWasOffline(true);
      setShowBanner(true);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      if (timeoutId !== null) {
        clearTimeout(timeoutId);
      }
    };
  }, [wasOffline]);

  // Don't render anything if online and banner shouldn't show
  if (isOnline && !showBanner) {
    return null;
  }

  return (
    <div
      className={`
        fixed bottom-4 ${isRTL ? 'left-4' : 'right-4'} z-50
        flex items-center gap-2 px-4 py-3 rounded-xl shadow-lg
        transition-all duration-300 transform
        ${isOnline
          ? 'bg-green-500 text-white animate-fade-in'
          : 'bg-amber-500 text-white'
        }
      `}
      role="alert"
      aria-live="polite"
    >
      {isOnline ? (
        <>
          <Wifi size={18} aria-hidden="true" />
          <span className="text-sm font-medium">{t('back_online')}</span>
        </>
      ) : (
        <>
          <WifiOff size={18} className="animate-pulse" aria-hidden="true" />
          <span className="text-sm font-medium">{t('offline')}</span>
        </>
      )}
    </div>
  );
};

export default NetworkStatus;
