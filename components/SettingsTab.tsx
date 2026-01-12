
import React from 'react';
import { Globe, DollarSign, Languages } from 'lucide-react';
import { ClinicState, ClinicSettings } from '../types';

interface SettingsTabProps {
  state: ClinicState;
  setState: React.Dispatch<React.SetStateAction<ClinicState>>;
  t: (key: any) => string;
}

const SettingsTab: React.FC<SettingsTabProps> = ({ state, setState, t }) => {
  const updateSettings = (updates: Partial<ClinicSettings>) => {
    setState(prev => ({
      ...prev,
      settings: { ...prev.settings, ...updates }
    }));
  };

  return (
    <div className="max-w-2xl mx-auto space-y-8 animate-in fade-in duration-500">
      <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm">
        <h3 className="text-xl font-bold text-slate-800 mb-6 flex items-center gap-2">
          <Globe className="text-blue-600" />
          {t('system_settings')}
        </h3>

        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2 flex items-center gap-2">
                <Languages size={18} className="text-slate-400" />
                {t('language')}
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button 
                  onClick={() => updateSettings({ language: 'en' })}
                  className={`py-2 px-4 rounded-xl font-bold border transition-all ${state.settings.language === 'en' ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-slate-600 border-slate-200'}`}
                >
                  English
                </button>
                <button 
                  onClick={() => updateSettings({ language: 'ar' })}
                  className={`py-2 px-4 rounded-xl font-bold border transition-all ${state.settings.language === 'ar' ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-slate-600 border-slate-200'}`}
                >
                  العربية
                </button>
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2 flex items-center gap-2">
                <DollarSign size={18} className="text-slate-400" />
                {t('currency_symbol')}
              </label>
              <input 
                type="text"
                className="w-full px-4 py-2 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500"
                value={state.settings.currencySymbol}
                onChange={(e) => updateSettings({ currencySymbol: e.target.value })}
                placeholder="$"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">
              {t('currency')}
            </label>
            <input 
              type="text"
              className="w-full px-4 py-2 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500"
              value={state.settings.currency}
              onChange={(e) => updateSettings({ currency: e.target.value })}
              placeholder="USD, EGP, SAR..."
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default SettingsTab;
