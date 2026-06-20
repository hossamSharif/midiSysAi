import React, { useEffect } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { RefreshCw, CheckCircle, X } from 'lucide-react';

interface ReloadPromptProps {
  t: (key: string) => string;
  isRTL: boolean;
}

const ReloadPrompt: React.FC<ReloadPromptProps> = ({ t, isRTL }) => {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    offlineReady: [offlineReady, setOfflineReady],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_swUrl, registration) {
      if (registration) {
        // Check for SW updates every hour
        setInterval(() => {
          registration.update();
        }, 60 * 60 * 1000);
      }
    },
  });

  // Auto-dismiss offline-ready toast after 5 seconds
  useEffect(() => {
    if (offlineReady) {
      const timer = setTimeout(() => setOfflineReady(false), 5000);
      return () => clearTimeout(timer);
    }
  }, [offlineReady, setOfflineReady]);

  if (!offlineReady && !needRefresh) return null;

  return (
    <div
      className={`
        fixed bottom-20 ${isRTL ? 'left-4' : 'right-4'} z-50
        max-w-sm w-full px-5 py-4 rounded-2xl shadow-2xl
        transition-all duration-300 transform
        ${needRefresh
          ? 'bg-blue-600 text-white'
          : 'bg-green-600 text-white'}
      `}
      role="alert"
      aria-live="polite"
    >
      <div className="flex items-start gap-3">
        {needRefresh ? (
          <RefreshCw size={20} className="shrink-0 mt-0.5" aria-hidden="true" />
        ) : (
          <CheckCircle size={20} className="shrink-0 mt-0.5" aria-hidden="true" />
        )}
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold">
            {needRefresh ? t('pwa_update_available') : t('pwa_offline_ready')}
          </p>
          <p className="text-xs opacity-90 mt-0.5">
            {needRefresh ? t('pwa_update_description') : t('pwa_offline_description')}
          </p>
          {needRefresh && (
            <button
              onClick={() => updateServiceWorker(true)}
              className="mt-2.5 px-4 py-1.5 bg-white text-blue-600 text-sm font-bold rounded-lg hover:bg-blue-50 transition-colors"
            >
              {t('pwa_reload')}
            </button>
          )}
        </div>
        <button
          onClick={() => {
            setNeedRefresh(false);
            setOfflineReady(false);
          }}
          className="shrink-0 p-1 rounded-lg hover:bg-white/20 transition-colors"
          aria-label="Dismiss"
        >
          <X size={16} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};

export default ReloadPrompt;
