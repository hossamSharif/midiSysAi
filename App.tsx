
import React, { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  Users,
  Stethoscope,
  FileText,
  CreditCard,
  Settings as SettingsIcon,
  LogOut,
  Menu,
  Activity,
  AlertCircle,
  ArrowLeft,
  Clock,
  BookOpen,
  Eye,
  EyeOff
} from 'lucide-react';
import {
  User,
  UserRole,
  Invoice,
} from './types';
import Dashboard from './components/Dashboard';
import Invoices from './components/Invoices';
import Doctors from './components/Doctors';
import Expenses from './components/Expenses';
import Services from './components/Services';
import UserManagement from './components/UserManagement';
import SettingsTab from './components/SettingsTab';
import LandingPage from './components/LandingPage';
import QueueManager from './components/QueueManager';
import DailyAccounts from './components/DailyAccounts';
import NetworkStatus from './components/NetworkStatus';
import SyncIndicator from './components/SyncIndicator';
import ReloadPrompt from './components/ReloadPrompt';
import InstallPrompt from './components/InstallPrompt';
import { translations } from './translations';
import { useAuth, useClinic } from './contexts';

const App: React.FC = () => {
  // T021: Use Firebase Auth via AuthContext
  const { user: authUser, isLoading: isAuthLoading, error: authError, login, logout, clearError } = useAuth();

  // T036-T042: Use ClinicContext for all clinic data (Firestore-backed)
  const { settings, invoices } = useClinic();

  const [showLogin, setShowLogin] = useState(false);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [viewInvoice, setViewInvoice] = useState<Invoice | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // Pre-auth language state (persisted to localStorage)
  const [landingLanguage, setLandingLanguageState] = useState<'en' | 'ar'>(
    () => (localStorage.getItem('medisys-landing-lang') as 'en' | 'ar') || 'ar'
  );

  const setLandingLanguage = (lang: 'en' | 'ar') => {
    setLandingLanguageState(lang);
    localStorage.setItem('medisys-landing-lang', lang);
  };

  // Use landing language for pre-auth, clinic settings for post-auth
  const activeLanguage = authUser ? settings.language : landingLanguage;

  const t = (key: keyof typeof translations.en) => {
    return translations[activeLanguage][key] || key;
  };

  const isRTL = activeLanguage === 'ar';

  // T021: Convert Firebase AuthUser to app User type
  const user: User | null = authUser ? {
    id: authUser.uid,
    email: authUser.email || '',
    name: authUser.name || authUser.email || 'User',
    role: authUser.role === 'ADMIN' ? UserRole.ADMIN : UserRole.RECEPTIONIST,
    active: authUser.active !== false,
    password: '', // Not used with Firebase Auth
  } : null;

  useEffect(() => {
    document.documentElement.dir = isRTL ? 'rtl' : 'ltr';
    document.documentElement.lang = settings.language;
  }, [settings.language, isRTL]);

  // T021: Use Firebase Auth for login
  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    clearError();
    setIsLoggingIn(true);

    const email = (e.currentTarget.elements.namedItem('email') as HTMLInputElement).value;
    const password = (e.currentTarget.elements.namedItem('password') as HTMLInputElement).value;

    const result = await login(email, password);
    if (result.success) {
      setShowLogin(false);
    }
    setIsLoggingIn(false);
  };

  // T021: Use Firebase Auth for logout
  const handleLogout = async () => {
    await logout();
    setActiveTab('dashboard');
    setShowLogin(false);
  };

  const handleViewInvoiceFromHistory = (invoiceId: string) => {
    const inv = invoices.find(i => i.id === invoiceId);
    if (inv) {
      setViewInvoice(inv);
      setActiveTab('invoices');
    }
  };

  // Show loading screen only while checking auth state
  // Clinic data loads progressively from cache — components show their own loading states
  if (isAuthLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center" dir={isRTL ? 'rtl' : 'ltr'}>
        <div className="flex flex-col items-center gap-4" role="status" aria-live="polite" aria-busy="true">
          <div className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center shadow-xl shadow-blue-100 animate-pulse" aria-hidden="true">
            <Stethoscope className="text-white w-10 h-10" aria-hidden="true" />
          </div>
          <div className="flex items-center gap-2">
            <span className="w-5 h-5 border-2 border-blue-600/30 border-t-blue-600 rounded-full animate-spin" aria-hidden="true"></span>
            <span className="text-slate-500 font-medium">{isRTL ? "جاري التحميل..." : "Loading..."}</span>
          </div>
        </div>
      </div>
    );
  }

  if (!user && !showLogin) {
    return <LandingPage t={t} isRTL={isRTL} onLoginClick={() => setShowLogin(true)} language={landingLanguage} onLanguageChange={setLandingLanguage} />;
  }

  if (!user && showLogin) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4" dir={isRTL ? 'rtl' : 'ltr'}>
        <div className="bg-white p-8 rounded-3xl shadow-2xl w-full max-w-md border border-slate-100 relative overflow-hidden">
          <div className="absolute top-0 inset-x-0 h-1 bg-blue-600"></div>
          <button
            onClick={() => setShowLogin(false)}
            className={`absolute top-6 ${isRTL ? 'left-6' : 'right-6'} text-slate-400 hover:text-slate-600 transition-colors`}
            aria-label={isRTL ? 'رجوع' : 'Go back'}
          >
            <ArrowLeft size={24} className={isRTL ? 'rotate-180' : ''} aria-hidden="true" />
          </button>
          <div className="flex flex-col items-center mb-8 pt-4">
            <div className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center mb-4 shadow-xl shadow-blue-100">
              <Stethoscope className="text-white w-10 h-10" aria-hidden="true" />
            </div>
            <h1 className="text-2xl font-black text-slate-800 tracking-tight">Medisys Clinic</h1>
            <p className="text-slate-500 font-medium">{isRTL ? "سجل دخولك إلى لوحة التحكم" : "Sign in to your dashboard"}</p>
          </div>
          <form onSubmit={handleLogin} className="space-y-4">
            {authError && (
              <div id="login-error" className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-xl text-red-600 text-sm" role="alert" aria-live="assertive">
                <AlertCircle size={18} className="shrink-0" aria-hidden="true" />
                <span>{authError}</span>
              </div>
            )}
            <div>
              <label htmlFor="email" className="block text-sm font-bold text-slate-700 mb-1.5">{t('email')}</label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="username"
                placeholder="you@example.com"
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                required
                disabled={isLoggingIn}
                aria-describedby={authError ? "login-error" : undefined}
              />
            </div>
            <div>
              <label htmlFor="password" className="block text-sm font-bold text-slate-700 mb-1.5">{t('password')}</label>
              <div className="relative">
                <input
                  id="password"
                  name="password"
                  autoComplete="current-password"
                  type={showPassword ? 'text' : 'password'}
                  className={`w-full ${isRTL ? 'pl-12 pr-4' : 'pr-12 pl-4'} py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all`}
                  required
                  disabled={isLoggingIn}
                  aria-describedby={authError ? "login-error" : undefined}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className={`absolute inset-y-0 ${isRTL ? 'left-0 pl-3 pr-2' : 'right-0 pr-3 pl-2'} flex items-center text-slate-400 hover:text-slate-600 transition-colors`}
                  aria-label={showPassword ? (isRTL ? 'إخفاء كلمة المرور' : 'Hide password') : (isRTL ? 'إظهار كلمة المرور' : 'Show password')}
                  aria-pressed={showPassword}
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff size={20} aria-hidden="true" /> : <Eye size={20} aria-hidden="true" />}
                </button>
              </div>
            </div>
            <button
              type="submit"
              disabled={isLoggingIn}
              className="w-full bg-blue-600 text-white py-4 rounded-xl font-black hover:bg-blue-700 transition-all shadow-lg shadow-blue-200 mt-2 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {isLoggingIn ? (
                <>
                  <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" aria-hidden="true"></span>
                  {isRTL ? "جاري التحميل..." : "Signing in..."}
                </>
              ) : (
                t('sign_in')
              )}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const menuItems = [
    { id: 'dashboard', label: t('dashboard'), icon: LayoutDashboard, roles: [UserRole.ADMIN, UserRole.RECEPTIONIST], permission: 'dashboard' },
    { id: 'queue', label: t('queue'), icon: Clock, roles: [UserRole.ADMIN, UserRole.RECEPTIONIST], permission: null }, // Always available
    { id: 'daily_accounts', label: t('daily_accounts'), icon: BookOpen, roles: [UserRole.ADMIN, UserRole.RECEPTIONIST], permission: 'dailyAccounts' },
    { id: 'invoices', label: t('invoices'), icon: FileText, roles: [UserRole.ADMIN, UserRole.RECEPTIONIST], permission: null }, // Always available
    { id: 'doctors', label: t('doctors'), icon: Stethoscope, roles: [UserRole.ADMIN, UserRole.RECEPTIONIST], permission: 'doctors' },
    { id: 'expenses', label: t('expenses'), icon: CreditCard, roles: [UserRole.ADMIN, UserRole.RECEPTIONIST], permission: 'expenses' },
    { id: 'services', label: t('services'), icon: Activity, roles: [UserRole.ADMIN], permission: 'services' },
    { id: 'users', label: t('staff'), icon: Users, roles: [UserRole.ADMIN], permission: 'users' },
    { id: 'settings', label: t('settings'), icon: SettingsIcon, roles: [UserRole.ADMIN], permission: 'settings' },
  ];

  const hasPermission = (permission: string | null): boolean => {
    if (!user) return false;
    if (user.role === UserRole.ADMIN) return true; // Admin has all permissions
    if (permission === null) return true; // No permission required (always available)
    return user.permissions?.[permission as keyof typeof user.permissions] || false;
  };

  const filteredMenuItems = menuItems.filter(item =>
    item.roles.includes(user!.role) && hasPermission(item.permission)
  );

  return (
    <div className={`min-h-screen bg-slate-50 flex ${isRTL ? 'flex-row-reverse' : ''}`} dir={isRTL ? 'rtl' : 'ltr'}>
      <aside className={`
        fixed inset-y-0 ${isRTL ? 'right-0' : 'left-0'} z-50 w-64 bg-white border-x border-slate-200 transform transition-transform duration-300 ease-in-out lg:relative lg:translate-x-0
        ${isSidebarOpen ? 'translate-x-0' : (isRTL ? 'translate-x-full' : '-translate-x-full')}
      `}>
        <div className="h-full flex flex-col">
          <div className="p-6 flex items-center gap-3">
            {settings.logoUrl ? (
              <img src={settings.logoUrl} alt="" className="w-10 h-10 rounded-xl object-contain" />
            ) : (
              <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-100">
                <Stethoscope className="text-white w-6 h-6" aria-hidden="true" />
              </div>
            )}
            <span className="text-xl font-bold text-slate-800 tracking-tight">{settings.clinicName || 'Medisys'}</span>
          </div>

          <nav className="flex-1 px-4 py-4 space-y-1" aria-label={isRTL ? 'القائمة الرئيسية' : 'Main navigation'}>
            {filteredMenuItems.map((item) => (
              <button
                key={item.id}
                onClick={() => { setActiveTab(item.id); setIsSidebarOpen(false); }}
                aria-current={activeTab === item.id ? 'page' : undefined}
                className={`
                  w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all
                  ${activeTab === item.id
                    ? 'bg-blue-50 text-blue-600 shadow-sm border border-blue-100'
                    : 'text-slate-500 hover:bg-slate-50 hover:text-slate-700'}
                `}
              >
                <item.icon size={20} className={isRTL ? 'ml-0 mr-0' : ''} aria-hidden="true" />
                {item.label}
              </button>
            ))}
          </nav>

          <div className="p-4 border-t border-slate-100">
            <div className="flex items-center gap-3 px-4 py-3 mb-4" role="group" aria-label={isRTL ? 'معلومات المستخدم' : 'User info'}>
              <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center" aria-hidden="true">
                <span className="text-xs font-bold text-slate-600 uppercase">{user?.name[0]}</span>
              </div>
              <div className="flex-1 overflow-hidden">
                <p className="text-sm font-semibold text-slate-800 truncate">{user?.name}</p>
                <p className="text-xs text-slate-500 truncate capitalize">{user?.role.toLowerCase()}</p>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium text-red-500 hover:bg-red-50 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 transition-colors"
            >
              <LogOut size={18} aria-hidden="true" />
              {t('logout')}
            </button>
          </div>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className="bg-white border-b border-slate-200 h-16 flex items-center justify-between px-4 lg:px-8 shrink-0">
          <button
            className="lg:hidden p-2 text-slate-600 rounded-lg hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
            onClick={() => setIsSidebarOpen(true)}
            aria-label={isRTL ? "فتح القائمة" : "Open menu"}
          >
            <Menu size={24} aria-hidden="true" />
          </button>
          <div className="flex-1 flex items-center justify-start gap-3">
             <h2 className="text-lg font-bold text-slate-800">{t(activeTab as any) || activeTab}</h2>
             <SyncIndicator t={t as (key: string) => string} />
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-4 lg:p-8">
          {activeTab === 'dashboard' && <Dashboard user={user!} t={t} />}
          {activeTab === 'queue' && <QueueManager t={t} />}
          {activeTab === 'daily_accounts' && <DailyAccounts t={t} onViewInvoice={handleViewInvoiceFromHistory} />}
          {activeTab === 'invoices' && (
            <Invoices
              user={user!}
              t={t}
              viewInvoice={viewInvoice}
              setViewInvoice={setViewInvoice}
            />
          )}
          {activeTab === 'doctors' && (
            <Doctors
              user={user!}
              t={t}
              onViewInvoice={handleViewInvoiceFromHistory}
            />
          )}
          {activeTab === 'expenses' && <Expenses user={user!} t={t} />}
          {activeTab === 'services' && <Services user={user!} t={t} />}
          {activeTab === 'users' && <UserManagement user={user!} t={t} />}
          {activeTab === 'settings' && <SettingsTab user={user!} t={t} />}
        </main>
      </div>

      {isSidebarOpen && (
        <div
          role="button"
          tabIndex={0}
          aria-label={isRTL ? 'إغلاق القائمة' : 'Close menu'}
          className="fixed inset-0 bg-slate-900/50 z-40 lg:hidden backdrop-blur-sm cursor-pointer"
          onClick={() => setIsSidebarOpen(false)}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') setIsSidebarOpen(false); }}
        />
      )}

      <NetworkStatus t={t as (key: string) => string} isRTL={isRTL} />
      <ReloadPrompt t={t as (key: string) => string} isRTL={isRTL} />
      <InstallPrompt t={t as (key: string) => string} isRTL={isRTL} />
    </div>
  );
};

export default App;
