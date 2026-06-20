
import React from 'react';
import { Stethoscope, ChevronRight, Activity, ShieldCheck, PieChart, Globe, Phone, Mail } from 'lucide-react';

interface LandingPageProps {
  onLoginClick: () => void;
  t: (key: any) => string;
  isRTL: boolean;
  language: 'en' | 'ar';
  onLanguageChange: (lang: 'en' | 'ar') => void;
}

const LandingPage: React.FC<LandingPageProps> = ({ onLoginClick, t, isRTL, language, onLanguageChange }) => {
  return (
    <div className="min-h-screen bg-white text-slate-900 overflow-x-hidden" dir={isRTL ? 'rtl' : 'ltr'}>
      {/* Navigation */}
      <nav className="fixed top-0 inset-x-0 h-20 bg-white/80 backdrop-blur-md z-50 border-b border-slate-100 px-6 lg:px-12 flex items-center justify-between" aria-label={isRTL ? 'التنقل الرئيسي' : 'Main navigation'}>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-200">
            <Stethoscope className="text-white w-6 h-6" aria-hidden="true" />
          </div>
          <span className="text-2xl font-black text-slate-800 tracking-tight">Medisys</span>
        </div>
        <div className="hidden md:flex items-center gap-8 text-sm font-semibold text-slate-600">
          <a href="#features" className="hover:text-blue-600 transition-colors">{t('features')}</a>
          <a href="#contact" className="hover:text-blue-600 transition-colors">{t('contact_us')}</a>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 bg-slate-100 rounded-lg p-0.5" role="radiogroup" aria-label={isRTL ? 'اختيار اللغة' : 'Language selection'}>
            <Globe size={14} className="text-slate-400 mx-1.5" aria-hidden="true" />
            <button
              onClick={() => onLanguageChange('en')}
              role="radio"
              aria-checked={language === 'en'}
              className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all ${
                language === 'en'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              EN
            </button>
            <button
              onClick={() => onLanguageChange('ar')}
              role="radio"
              aria-checked={language === 'ar'}
              className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all ${
                language === 'ar'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              AR
            </button>
          </div>
          <button
            onClick={onLoginClick}
            className="px-6 py-2.5 bg-slate-900 text-white rounded-xl text-sm font-bold hover:bg-slate-800 transition-all shadow-md"
          >
            {t('login_btn')}
          </button>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative pt-40 pb-20 px-6 lg:px-12 max-w-7xl mx-auto text-center">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-blue-50 text-blue-600 rounded-full text-xs font-bold mb-8 animate-bounce">
          <Activity size={14} aria-hidden="true" />
          New: Gemini AI Financial Insights
        </div>
        <h1 className="text-5xl lg:text-7xl font-black text-slate-900 leading-tight mb-8">
          {t('hero_title')}
        </h1>
        <p className="text-xl text-slate-500 max-w-2xl mx-auto mb-10 leading-relaxed">
          {t('hero_subtitle')}
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <button 
            onClick={onLoginClick}
            className="w-full sm:w-auto px-10 py-4 bg-blue-600 text-white rounded-2xl text-lg font-bold hover:bg-blue-700 transition-all shadow-xl shadow-blue-200 flex items-center justify-center gap-2"
          >
            {t('get_started')}
            <ChevronRight size={20} className={isRTL ? 'rotate-180' : ''} aria-hidden="true" />
          </button>
          <button
            onClick={onLoginClick}
            className="w-full sm:w-auto px-10 py-4 bg-white text-slate-700 border border-slate-200 rounded-2xl text-lg font-bold hover:bg-slate-50 transition-all"
            title={isRTL ? "بيانات الدخول التجريبية مُعبأة مسبقًا" : "Demo credentials are pre-filled"}
          >
            {t('view_demo')}
          </button>
        </div>
        
        {/* Mockup Preview */}
        <div className="mt-20 relative">
          <div className="absolute inset-0 bg-blue-600/5 blur-3xl rounded-full scale-75 -z-10"></div>
          <div className="bg-slate-900 rounded-3xl p-2 shadow-2xl border border-slate-800 max-w-5xl mx-auto overflow-hidden">
             <div className="bg-slate-800 rounded-2xl aspect-[16/9] flex items-center justify-center">
                <div className="text-white/20 flex flex-col items-center">
                   <Activity size={80} className="mb-4" aria-hidden="true" />
                   <p className="font-bold text-2xl tracking-widest uppercase">Dashboard Preview</p>
                </div>
             </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-24 px-6 bg-slate-50 border-y border-slate-100">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl lg:text-4xl font-black text-slate-900 mb-4">{t('features')}</h2>
            <p className="text-slate-500">Everything you need to scale your clinical practice.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <FeatureCard
              icon={<ShieldCheck className="text-blue-600" size={32} aria-hidden="true" />}
              title={t('feature_1_title')}
              desc={t('feature_1_desc')}
            />
            <FeatureCard
              icon={<PieChart className="text-indigo-600" size={32} aria-hidden="true" />}
              title={t('feature_2_title')}
              desc={t('feature_2_desc')}
            />
            <FeatureCard
              icon={<Activity className="text-emerald-600" size={32} aria-hidden="true" />}
              title={t('feature_3_title')}
              desc={t('feature_3_desc')}
            />
          </div>
        </div>
      </section>

      {/* Contact Section */}
      <section id="contact" className="py-24 px-6 max-w-7xl mx-auto">
        <div className="text-center mb-16">
          <h2 className="text-3xl lg:text-5xl font-black text-slate-900 mb-4">{t('contact_heading')}</h2>
          <p className="text-slate-500 max-w-2xl mx-auto leading-relaxed">{t('contact_subtitle')}</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto items-center">
          {/* WhatsApp Card */}
          <a
            href="https://wa.me/249923007930"
            target="_blank"
            rel="noopener noreferrer"
            className="bg-white border border-slate-200 rounded-3xl p-8 text-center hover:shadow-xl hover:-translate-y-1 transition-all group"
          >
            <div className="w-16 h-16 bg-green-500 rounded-2xl flex items-center justify-center mx-auto mb-5 group-hover:scale-110 transition-transform">
              <svg viewBox="0 0 24 24" fill="white" className="w-8 h-8" aria-hidden="true">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
              </svg>
            </div>
            <h3 className="text-xl font-bold text-slate-900 mb-2">{t('whatsapp')}</h3>
            <p className="text-slate-500 text-sm mb-5">{t('whatsapp_subtitle')}</p>
            <div className="inline-flex items-center gap-2 px-4 py-2.5 border border-slate-200 rounded-xl text-sm font-semibold text-green-600 hover:bg-green-50 transition-colors" dir="ltr">
              <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4" aria-hidden="true">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
              </svg>
              +249923007930
            </div>
          </a>

          {/* Call Card (Highlighted/Elevated) */}
          <a
            href="tel:+249123149788"
            className="bg-gradient-to-b from-green-50 to-white border-2 border-green-200 rounded-3xl p-10 text-center shadow-xl md:-translate-y-4 hover:-translate-y-5 transition-all group relative"
          >
            <div className="absolute -top-4 left-1/2 -translate-x-1/2 inline-flex items-center gap-1.5 px-4 py-1.5 bg-green-700 text-white rounded-full text-xs font-bold shadow-lg">
              <Phone size={12} aria-hidden="true" />
              {t('call_now')}
            </div>
            <div className="w-20 h-20 bg-amber-400 rounded-full flex items-center justify-center mx-auto mb-5 group-hover:scale-110 transition-transform shadow-lg shadow-amber-200">
              <Phone className="text-slate-900 w-9 h-9" aria-hidden="true" />
            </div>
            <h3 className="text-2xl font-bold text-slate-900 mb-2">{t('call_us')}</h3>
            <p className="text-slate-500 text-sm mb-5">{t('call_subtitle')}</p>
            <div className="inline-flex items-center justify-center w-full px-6 py-3 bg-green-800 text-white rounded-xl text-base font-bold hover:bg-green-900 transition-colors" dir="ltr">
              +249123149788
            </div>
          </a>

          {/* Email Card */}
          <a
            href="mailto:hossamsharif1990@gmail.com"
            className="bg-white border border-slate-200 rounded-3xl p-8 text-center hover:shadow-xl hover:-translate-y-1 transition-all group"
          >
            <div className="w-16 h-16 bg-slate-800 rounded-2xl flex items-center justify-center mx-auto mb-5 group-hover:scale-110 transition-transform">
              <Mail className="text-white w-8 h-8" aria-hidden="true" />
            </div>
            <h3 className="text-xl font-bold text-slate-900 mb-2">{t('email_us')}</h3>
            <p className="text-slate-500 text-sm mb-5">{t('email_subtitle')}</p>
            <div className="inline-flex items-center gap-2 px-4 py-2.5 border border-slate-200 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors truncate max-w-full" dir="ltr">
              <Mail size={14} className="shrink-0" aria-hidden="true" />
              <span className="truncate">hossamsharif1990@gmail.com</span>
            </div>
          </a>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 border-t border-slate-100 px-6">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
              <Stethoscope className="text-white w-5 h-5" aria-hidden="true" />
            </div>
            <span className="text-xl font-black text-slate-800">Medisys</span>
          </div>
          <p className="text-slate-400 text-sm">
            {t('footer_text')}
          </p>
        </div>
      </footer>

      {/* Floating WhatsApp Button */}
      <a
        href="https://wa.me/249923007930"
        target="_blank"
        rel="noopener noreferrer"
        className="fixed bottom-6 left-6 z-50 w-14 h-14 bg-green-500 rounded-full flex items-center justify-center shadow-lg shadow-green-300/50 hover:bg-green-600 hover:scale-110 transition-all"
        aria-label="WhatsApp"
      >
        <svg viewBox="0 0 24 24" fill="white" className="w-7 h-7" aria-hidden="true">
          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
        </svg>
        {/* Pulse animation ring */}
        <span className="absolute inset-0 rounded-full bg-green-400 animate-ping opacity-25" aria-hidden="true"></span>
      </a>
    </div>
  );
};

const FeatureCard = ({ icon, title, desc }: { icon: React.ReactNode; title: string; desc: string }) => (
  <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm hover:shadow-xl hover:-translate-y-2 transition-all group">
    <div className="mb-6 p-4 bg-slate-50 rounded-2xl w-fit group-hover:scale-110 transition-transform">
      {icon}
    </div>
    <h3 className="text-xl font-bold text-slate-900 mb-4">{title}</h3>
    <p className="text-slate-500 leading-relaxed">{desc}</p>
  </div>
);

export default LandingPage;
