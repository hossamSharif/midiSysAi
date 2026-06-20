import React, { useState, useEffect } from 'react';
import { Download, X, Smartphone } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface InstallPromptProps {
  t: (key: string) => string;
  isRTL: boolean;
}

const DISMISS_KEY = 'medisys-pwa-install-dismissed';
const COOLDOWN_DAYS = 7;

const InstallPrompt: React.FC<InstallPromptProps> = ({ t, isRTL }) => {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [show, setShow] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const dismissed = localStorage.getItem(DISMISS_KEY);
    if (dismissed) {
      const dismissedAt = parseInt(dismissed, 10);
      if (Date.now() - dismissedAt < COOLDOWN_DAYS * 24 * 60 * 60 * 1000) {
        return;
      }
    }

    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setShow(true);
      // Trigger entrance animation after mount
      requestAnimationFrame(() => {
        requestAnimationFrame(() => setVisible(true));
      });
    };

    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      dismiss(false);
    }
    setDeferredPrompt(null);
  };

  const dismiss = (persist: boolean) => {
    setVisible(false);
    setTimeout(() => setShow(false), 300);
    if (persist) {
      localStorage.setItem(DISMISS_KEY, Date.now().toString());
    }
  };

  if (!show) return null;

  return (
    <div
      className={`
        fixed bottom-6 ${isRTL ? 'left-4 right-4 sm:left-6 sm:right-auto' : 'left-4 right-4 sm:right-6 sm:left-auto'}
        z-50 sm:max-w-md
        transition-all duration-300 ease-out
        ${visible ? 'translate-y-0 opacity-100' : 'translate-y-8 opacity-0'}
      `}
      role="alert"
      aria-live="polite"
    >
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 to-slate-800 shadow-2xl shadow-slate-900/30 ring-1 ring-white/10">
        {/* Accent bar */}
        <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-blue-500 via-blue-400 to-cyan-400" />

        <div className="px-5 py-4">
          <div className="flex items-center gap-3.5">
            {/* App icon preview */}
            <div className="relative shrink-0">
              <div className="w-12 h-12 bg-blue-600 rounded-[14px] flex items-center justify-center shadow-lg shadow-blue-500/30">
                <Smartphone size={22} className="text-white" aria-hidden="true" />
              </div>
              <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-green-500 rounded-full flex items-center justify-center ring-2 ring-slate-900">
                <Download size={10} className="text-white" aria-hidden="true" />
              </div>
            </div>

            {/* Content */}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-white">{t('pwa_install')}</p>
              <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">{t('pwa_install_description')}</p>
            </div>

            {/* Dismiss */}
            <button
              onClick={() => dismiss(true)}
              className="shrink-0 p-1.5 rounded-lg text-slate-500 hover:text-slate-300 hover:bg-white/10 transition-colors"
              aria-label="Dismiss"
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>

          {/* Action buttons */}
          <div className={`flex items-center gap-2.5 mt-3.5 ${isRTL ? 'flex-row-reverse' : ''}`}>
            <button
              onClick={handleInstall}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold rounded-xl transition-all active:scale-[0.98] shadow-lg shadow-blue-600/25"
            >
              <Download size={15} aria-hidden="true" />
              {t('pwa_install')}
            </button>
            <button
              onClick={() => dismiss(true)}
              className="px-4 py-2.5 text-slate-400 hover:text-white text-sm font-medium rounded-xl hover:bg-white/10 transition-colors"
            >
              {t('cancel')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default InstallPrompt;
