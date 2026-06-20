/**
 * SyncIndicator Component
 * Small inline indicator for the app header showing sync/connectivity state.
 * Shows a cloud icon with status: synced (check), syncing (animated), offline (x)
 */

import React from 'react';
import { Cloud, CloudOff, RefreshCw } from 'lucide-react';
import { useConnectivity } from '../contexts/ConnectivityContext';

interface SyncIndicatorProps {
  t: (key: string) => string;
}

const SyncIndicator: React.FC<SyncIndicatorProps> = ({ t }) => {
  const { isOnline, isSyncing, hasPendingWrites } = useConnectivity();

  if (!isOnline) {
    return (
      <div className="flex items-center gap-1.5 text-amber-500" title={t('working_offline')}>
        <CloudOff size={16} />
        <span className="text-xs font-medium hidden sm:inline">{t('offline')}</span>
      </div>
    );
  }

  if (isSyncing || hasPendingWrites) {
    return (
      <div className="flex items-center gap-1.5 text-blue-500" title={t('syncing')}>
        <RefreshCw size={16} className="animate-spin" />
        <span className="text-xs font-medium hidden sm:inline">{t('syncing')}</span>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-1.5 text-green-500" title={t('all_synced')}>
      <Cloud size={16} />
    </div>
  );
};

export default SyncIndicator;
