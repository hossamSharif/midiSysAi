/**
 * NetworkStatus Component
 * FR-011: Offline capability indicator with sync status
 * T072: Network connectivity detection and offline indicator
 * Shows three states: offline (amber), syncing (blue), back online (green)
 */

import React, { useState, useEffect, useRef } from 'react';
import { Wifi, WifiOff, RefreshCw } from 'lucide-react';
import { useConnectivity } from '../contexts/ConnectivityContext';

interface NetworkStatusProps {
  t: (key: string) => string;
  isRTL: boolean;
}

const NetworkStatus: React.FC<NetworkStatusProps> = ({ t, isRTL }) => {
  const { isOnline, isSyncing } = useConnectivity();
  const [showBanner, setShowBanner] = useState(false);
  const [bannerState, setBannerState] = useState<'offline' | 'syncing' | 'synced'>('synced');
  const wasOfflineRef = useRef(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!isOnline) {
      // Device went offline
      wasOfflineRef.current = true;
      setBannerState('offline');
      setShowBanner(true);
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }
    } else if (isSyncing && wasOfflineRef.current) {
      // Back online but still syncing pending writes
      setBannerState('syncing');
      setShowBanner(true);
    } else if (isOnline && wasOfflineRef.current) {
      // Back online and fully synced
      setBannerState('synced');
      setShowBanner(true);
      timeoutRef.current = setTimeout(() => {
        setShowBanner(false);
        wasOfflineRef.current = false;
      }, 3000);
    }

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [isOnline, isSyncing]);

  if (!showBanner) {
    return null;
  }

  const bannerStyles = {
    offline: 'bg-amber-500 text-white',
    syncing: 'bg-blue-500 text-white',
    synced: 'bg-green-500 text-white',
  };

  const bannerContent = {
    offline: {
      icon: <WifiOff size={18} className="animate-pulse" aria-hidden="true" />,
      text: t('offline'),
      subtext: t('offline_changes_queued'),
    },
    syncing: {
      icon: <RefreshCw size={18} className="animate-spin" aria-hidden="true" />,
      text: t('syncing'),
      subtext: null,
    },
    synced: {
      icon: <Wifi size={18} aria-hidden="true" />,
      text: t('all_synced'),
      subtext: null,
    },
  };

  const content = bannerContent[bannerState];

  return (
    <div
      className={`
        fixed bottom-4 ${isRTL ? 'left-4' : 'right-4'} z-50
        flex items-center gap-2 px-4 py-3 rounded-xl shadow-lg
        transition-all duration-300 transform
        ${bannerStyles[bannerState]}
      `}
      role="alert"
      aria-live="polite"
    >
      {content.icon}
      <div className="flex flex-col">
        <span className="text-sm font-medium">{content.text}</span>
        {content.subtext && (
          <span className="text-xs opacity-80">{content.subtext}</span>
        )}
      </div>
    </div>
  );
};

export default NetworkStatus;
