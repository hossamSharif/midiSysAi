/**
 * T041: SettingsTab.tsx updated to use Firestore for clinic settings via ClinicContext
 * T068: Role validation - only admin can modify settings
 * Profile management, logo upload, password change, system settings
 */

import React, { useState, useRef } from 'react';
import { Globe, DollarSign, Languages, Lock, Building2, Upload, Trash2, Key, Image, Check, AlertCircle, Phone, Mail, MapPin, RefreshCw, Shield } from 'lucide-react';
import { ClinicSettings, User, UserRole } from '../types';
import { useClinic } from '../contexts';
import { useAuth } from '../contexts';
import { uploadClinicLogo, deleteClinicLogo } from '../services/firebase';

interface SettingsTabProps {
  user: User;
  t: (key: any) => string;
}

const SettingsTab: React.FC<SettingsTabProps> = ({ user, t }) => {
  // T041: Use ClinicContext instead of state props
  const { settings, updateSettings, reconcileBalances, reconcileDoctorBalances } = useClinic();
  const { changeUserPassword, user: authUser } = useAuth();
  const clinicId = authUser?.clinicId || 'clinic-demo';

  // T068: Role validation - only admin can modify settings
  const isAdmin = user.role === UserRole.ADMIN;

  // Password form state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState('');
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  // Logo state
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const [logoMessage, setLogoMessage] = useState('');
  const [logoError, setLogoError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Profile save feedback
  const [profileSaved, setProfileSaved] = useState(false);

  // Reconciliation state
  const [isReconciling, setIsReconciling] = useState(false);
  const [reconcileMessage, setReconcileMessage] = useState('');
  const [reconcileError, setReconcileError] = useState('');

  const isRTL = settings.language === 'ar';

  const handleUpdateSettings = async (updates: Partial<ClinicSettings>) => {
    await updateSettings(updates);
  };

  const handleProfileChange = async (field: string, value: string) => {
    if (!isAdmin) return;
    await handleUpdateSettings({ [field]: value } as any);
    setProfileSaved(true);
    setTimeout(() => setProfileSaved(false), 2000);
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setLogoError('');
    setLogoMessage('');
    setIsUploadingLogo(true);

    try {
      const result = await uploadClinicLogo(clinicId, file, settings.language);

      if (result.success && result.url) {
        await handleUpdateSettings({ logoUrl: result.url });
        setLogoMessage(t('logo_uploaded'));
        setTimeout(() => setLogoMessage(''), 3000);
      } else {
        setLogoError(result.error || t('logo_type_error'));
        setTimeout(() => setLogoError(''), 5000);
      }
    } catch (error) {
      console.error('Logo upload failed:', error);
      setLogoError(isRTL ? 'فشل رفع الصورة. يرجى المحاولة مرة أخرى.' : 'Failed to upload image. Please try again.');
      setTimeout(() => setLogoError(''), 5000);
    } finally {
      setIsUploadingLogo(false);
      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleLogoRemove = async () => {
    setLogoError('');
    setLogoMessage('');
    setIsUploadingLogo(true);

    try {
      await deleteClinicLogo(clinicId);
      await handleUpdateSettings({ logoUrl: '' });
      setLogoMessage(t('logo_removed'));
      setTimeout(() => setLogoMessage(''), 3000);
    } catch (error) {
      console.error('Logo remove failed:', error);
      setLogoError(isRTL ? 'فشل حذف الصورة.' : 'Failed to remove logo.');
      setTimeout(() => setLogoError(''), 5000);
    } finally {
      setIsUploadingLogo(false);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError('');
    setPasswordSuccess('');

    if (newPassword.length < 6) {
      setPasswordError(t('password_too_short'));
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError(t('passwords_mismatch'));
      return;
    }

    setIsChangingPassword(true);

    const result = await changeUserPassword(currentPassword, newPassword);

    if (result.success) {
      setPasswordSuccess(t('password_changed'));
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setTimeout(() => setPasswordSuccess(''), 5000);
    } else {
      setPasswordError(result.error || t('wrong_current_password'));
    }

    setIsChangingPassword(false);
  };

  const handleReconcileBalances = async () => {
    setIsReconciling(true);
    setReconcileMessage('');
    setReconcileError('');

    const result = await reconcileBalances();
    if (result) {
      setReconcileMessage(
        `${t('reconcile_success')} (${isRTL ? 'نقدي' : 'Cash'}: ${settings.currencySymbol}${result.balanceCash.toLocaleString()}, ${isRTL ? 'بنك' : 'Bank'}: ${settings.currencySymbol}${result.balanceBank.toLocaleString()})`
      );
      setTimeout(() => setReconcileMessage(''), 8000);
    } else {
      setReconcileError(t('reconcile_error'));
      setTimeout(() => setReconcileError(''), 5000);
    }

    setIsReconciling(false);
  };

  const handleReconcileDoctors = async () => {
    setIsReconciling(true);
    setReconcileMessage('');
    setReconcileError('');

    const success = await reconcileDoctorBalances();
    if (success) {
      setReconcileMessage(t('reconcile_doctor_success'));
      setTimeout(() => setReconcileMessage(''), 5000);
    } else {
      setReconcileError(t('reconcile_error'));
      setTimeout(() => setReconcileError(''), 5000);
    }

    setIsReconciling(false);
  };

  return (
    <div className="max-w-2xl mx-auto space-y-8 animate-in fade-in duration-500">
      {!isAdmin && (
        <div className="flex items-center gap-2 p-4 bg-amber-50 border border-amber-200 rounded-xl text-amber-700" role="alert">
          <Lock size={18} className="shrink-0" aria-hidden="true" />
          <span className="text-sm font-medium">
            {isRTL ? 'يمكن للمسؤول فقط تعديل الإعدادات.' : 'Only administrators can modify settings.'}
          </span>
        </div>
      )}

      {/* Clinic Profile Card */}
      <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm">
        <h3 className="text-xl font-bold text-slate-800 mb-6 flex items-center gap-2">
          <Building2 className="text-blue-600" aria-hidden="true" />
          {t('clinic_profile')}
        </h3>

        {profileSaved && (
          <div className="flex items-center gap-2 p-3 mb-4 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-700 animate-in fade-in duration-200" role="status">
            <Check size={16} aria-hidden="true" />
            <span className="text-sm font-medium">{t('profile_saved')}</span>
          </div>
        )}

        <div className="space-y-4">
          <div>
            <label htmlFor="clinic-name" className="block text-sm font-semibold text-slate-700 mb-2 flex items-center gap-2">
              <Building2 size={16} className="text-slate-400" aria-hidden="true" />
              {t('clinic_name')}
            </label>
            <input
              id="clinic-name"
              type="text"
              className={`w-full px-4 py-2 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 ${!isAdmin ? 'bg-slate-50 cursor-not-allowed' : ''}`}
              value={settings.clinicName || ''}
              onChange={(e) => isAdmin && handleProfileChange('clinicName', e.target.value)}
              placeholder={isRTL ? 'اسم العيادة' : 'Clinic Name'}
              disabled={!isAdmin}
              readOnly={!isAdmin}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="clinic-phone" className="block text-sm font-semibold text-slate-700 mb-2 flex items-center gap-2">
                <Phone size={16} className="text-slate-400" aria-hidden="true" />
                {t('clinic_phone')}
              </label>
              <input
                id="clinic-phone"
                type="tel"
                className={`w-full px-4 py-2 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 ${!isAdmin ? 'bg-slate-50 cursor-not-allowed' : ''}`}
                value={settings.clinicPhone || ''}
                onChange={(e) => isAdmin && handleProfileChange('clinicPhone', e.target.value)}
                placeholder={isRTL ? 'رقم الهاتف' : 'Phone Number'}
                disabled={!isAdmin}
                readOnly={!isAdmin}
              />
            </div>
            <div>
              <label htmlFor="clinic-email" className="block text-sm font-semibold text-slate-700 mb-2 flex items-center gap-2">
                <Mail size={16} className="text-slate-400" aria-hidden="true" />
                {t('clinic_email')}
              </label>
              <input
                id="clinic-email"
                type="email"
                className={`w-full px-4 py-2 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 ${!isAdmin ? 'bg-slate-50 cursor-not-allowed' : ''}`}
                value={settings.clinicEmail || ''}
                onChange={(e) => isAdmin && handleProfileChange('clinicEmail', e.target.value)}
                placeholder={isRTL ? 'البريد الإلكتروني' : 'Email Address'}
                disabled={!isAdmin}
                readOnly={!isAdmin}
              />
            </div>
          </div>

          <div>
            <label htmlFor="clinic-address" className="block text-sm font-semibold text-slate-700 mb-2 flex items-center gap-2">
              <MapPin size={16} className="text-slate-400" aria-hidden="true" />
              {t('clinic_address')}
            </label>
            <input
              id="clinic-address"
              type="text"
              className={`w-full px-4 py-2 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 ${!isAdmin ? 'bg-slate-50 cursor-not-allowed' : ''}`}
              value={settings.clinicAddress || ''}
              onChange={(e) => isAdmin && handleProfileChange('clinicAddress', e.target.value)}
              placeholder={isRTL ? 'العنوان' : 'Address'}
              disabled={!isAdmin}
              readOnly={!isAdmin}
            />
          </div>
        </div>
      </div>

      {/* Logo Upload Card */}
      {isAdmin && (
        <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm">
          <h3 className="text-xl font-bold text-slate-800 mb-6 flex items-center gap-2">
            <Image className="text-blue-600" aria-hidden="true" />
            {t('clinic_logo')}
          </h3>

          {logoMessage && (
            <div className="flex items-center gap-2 p-3 mb-4 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-700 animate-in fade-in duration-200" role="status">
              <Check size={16} aria-hidden="true" />
              <span className="text-sm font-medium">{logoMessage}</span>
            </div>
          )}

          {logoError && (
            <div className="flex items-center gap-2 p-3 mb-4 bg-red-50 border border-red-200 rounded-xl text-red-700 animate-in fade-in duration-200" role="alert">
              <AlertCircle size={16} aria-hidden="true" />
              <span className="text-sm font-medium">{logoError}</span>
            </div>
          )}

          <div className="flex items-center gap-6">
            <div className="w-24 h-24 rounded-2xl border-2 border-dashed border-slate-200 flex items-center justify-center bg-slate-50 overflow-hidden shrink-0">
              {settings.logoUrl ? (
                <img src={settings.logoUrl} alt={t('clinic_logo')} className="w-full h-full object-contain" />
              ) : (
                <Image size={32} className="text-slate-300" aria-hidden="true" />
              )}
            </div>

            <div className="flex flex-col gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleLogoUpload}
                aria-label={t('upload_logo')}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploadingLogo}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-xl font-bold text-sm hover:bg-blue-700 transition-all disabled:opacity-50"
              >
                {isUploadingLogo ? (
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" aria-hidden="true" />
                ) : (
                  <Upload size={16} aria-hidden="true" />
                )}
                {settings.logoUrl ? t('change_logo') : t('upload_logo')}
              </button>
              {settings.logoUrl && (
                <button
                  type="button"
                  onClick={handleLogoRemove}
                  disabled={isUploadingLogo}
                  className="flex items-center gap-2 px-4 py-2 bg-red-50 text-red-600 rounded-xl font-bold text-sm hover:bg-red-100 transition-all disabled:opacity-50"
                >
                  <Trash2 size={16} aria-hidden="true" />
                  {t('remove_logo')}
                </button>
              )}
              <p className="text-xs text-slate-400 mt-1">
                {isRTL ? 'الحد الأقصى 2 ميجابايت. صور فقط.' : 'Max 2MB. Images only.'}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Password Change Card */}
      {isAdmin && (
        <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm">
          <h3 className="text-xl font-bold text-slate-800 mb-6 flex items-center gap-2">
            <Key className="text-blue-600" aria-hidden="true" />
            {t('change_password')}
          </h3>

          {passwordSuccess && (
            <div className="flex items-center gap-2 p-3 mb-4 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-700 animate-in fade-in duration-200" role="status">
              <Check size={16} aria-hidden="true" />
              <span className="text-sm font-medium">{passwordSuccess}</span>
            </div>
          )}

          {passwordError && (
            <div className="flex items-center gap-2 p-3 mb-4 bg-red-50 border border-red-200 rounded-xl text-red-700 animate-in fade-in duration-200" role="alert">
              <AlertCircle size={16} aria-hidden="true" />
              <span className="text-sm font-medium">{passwordError}</span>
            </div>
          )}

          <form onSubmit={handlePasswordChange} className="space-y-4">
            <div>
              <label htmlFor="current-password" className="block text-sm font-semibold text-slate-700 mb-2">
                {t('current_password')}
              </label>
              <input
                id="current-password"
                type="password"
                required
                className="w-full px-4 py-2 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                autoComplete="current-password"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="new-password" className="block text-sm font-semibold text-slate-700 mb-2">
                  {t('new_password')}
                </label>
                <input
                  id="new-password"
                  type="password"
                  required
                  minLength={6}
                  className="w-full px-4 py-2 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  autoComplete="new-password"
                />
              </div>
              <div>
                <label htmlFor="confirm-password" className="block text-sm font-semibold text-slate-700 mb-2">
                  {t('confirm_password')}
                </label>
                <input
                  id="confirm-password"
                  type="password"
                  required
                  minLength={6}
                  className="w-full px-4 py-2 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  autoComplete="new-password"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isChangingPassword}
              className="flex items-center gap-2 px-6 py-2.5 bg-blue-600 text-white rounded-xl font-bold text-sm hover:bg-blue-700 transition-all disabled:opacity-50"
            >
              {isChangingPassword ? (
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" aria-hidden="true" />
              ) : (
                <Key size={16} aria-hidden="true" />
              )}
              {t('change_password')}
            </button>
          </form>
        </div>
      )}

      {/* System Settings Card */}
      <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm">
        <h3 className="text-xl font-bold text-slate-800 mb-6 flex items-center gap-2">
          <Globe className="text-blue-600" aria-hidden="true" />
          {t('system_settings')}
        </h3>

        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2 flex items-center gap-2">
                <Languages size={18} className="text-slate-400" aria-hidden="true" />
                {t('language')}
              </label>
              <div className="grid grid-cols-2 gap-2" role="group" aria-label={t('language')}>
                <button
                  onClick={() => isAdmin && handleUpdateSettings({ language: 'en' })}
                  disabled={!isAdmin}
                  className={`py-2 px-4 rounded-xl font-bold border transition-all ${settings.language === 'en' ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-slate-600 border-slate-200'} ${!isAdmin ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  English
                </button>
                <button
                  onClick={() => isAdmin && handleUpdateSettings({ language: 'ar' })}
                  disabled={!isAdmin}
                  className={`py-2 px-4 rounded-xl font-bold border transition-all ${settings.language === 'ar' ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-slate-600 border-slate-200'} ${!isAdmin ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  العربية
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="currency-symbol" className="block text-sm font-semibold text-slate-700 mb-2 flex items-center gap-2">
                <DollarSign size={18} className="text-slate-400" aria-hidden="true" />
                {t('currency_symbol')}
              </label>
              <input
                id="currency-symbol"
                type="text"
                className={`w-full px-4 py-2 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 ${!isAdmin ? 'bg-slate-50 cursor-not-allowed' : ''}`}
                value={settings.currencySymbol}
                onChange={(e) => isAdmin && handleUpdateSettings({ currencySymbol: e.target.value })}
                placeholder="$"
                disabled={!isAdmin}
                readOnly={!isAdmin}
              />
            </div>
          </div>

          <div>
            <label htmlFor="currency-name" className="block text-sm font-semibold text-slate-700 mb-2">
              {t('currency')}
            </label>
            <input
              id="currency-name"
              type="text"
              className={`w-full px-4 py-2 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 ${!isAdmin ? 'bg-slate-50 cursor-not-allowed' : ''}`}
              value={settings.currency}
              onChange={(e) => isAdmin && handleUpdateSettings({ currency: e.target.value })}
              placeholder="USD, EGP, SAR..."
              disabled={!isAdmin}
              readOnly={!isAdmin}
            />
          </div>
        </div>
      </div>

      {/* Data Integrity / Reconciliation Card */}
      {isAdmin && (
        <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm">
          <h3 className="text-xl font-bold text-slate-800 mb-2 flex items-center gap-2">
            <Shield className="text-blue-600" aria-hidden="true" />
            {t('data_integrity')}
          </h3>
          <p className="text-sm text-slate-500 mb-6">
            {isRTL
              ? 'أدوات لإصلاح الأرصدة في حالة عدم التطابق بين البيانات المالية.'
              : 'Tools to fix balances when financial data becomes inconsistent.'}
          </p>

          {reconcileMessage && (
            <div className="flex items-center gap-2 p-3 mb-4 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-700 animate-in fade-in duration-200" role="status">
              <Check size={16} aria-hidden="true" />
              <span className="text-sm font-medium">{reconcileMessage}</span>
            </div>
          )}

          {reconcileError && (
            <div className="flex items-center gap-2 p-3 mb-4 bg-red-50 border border-red-200 rounded-xl text-red-700 animate-in fade-in duration-200" role="alert">
              <AlertCircle size={16} aria-hidden="true" />
              <span className="text-sm font-medium">{reconcileError}</span>
            </div>
          )}

          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-100">
              <div>
                <p className="text-sm font-bold text-slate-800">{t('reconcile_balances')}</p>
                <p className="text-xs text-slate-500 mt-1">{t('reconcile_balances_desc')}</p>
              </div>
              <button
                onClick={handleReconcileBalances}
                disabled={isReconciling}
                className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 text-white rounded-xl font-bold text-sm hover:bg-blue-700 transition-all disabled:opacity-50 shrink-0"
              >
                {isReconciling ? (
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" aria-hidden="true" />
                ) : (
                  <RefreshCw size={16} aria-hidden="true" />
                )}
                {t('reconcile_balances')}
              </button>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-100">
              <div>
                <p className="text-sm font-bold text-slate-800">{t('reconcile_doctor_balances')}</p>
                <p className="text-xs text-slate-500 mt-1">{t('reconcile_doctor_balances_desc')}</p>
              </div>
              <button
                onClick={handleReconcileDoctors}
                disabled={isReconciling}
                className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 text-white rounded-xl font-bold text-sm hover:bg-blue-700 transition-all disabled:opacity-50 shrink-0"
              >
                {isReconciling ? (
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" aria-hidden="true" />
                ) : (
                  <RefreshCw size={16} aria-hidden="true" />
                )}
                {t('reconcile_doctor_balances')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SettingsTab;
