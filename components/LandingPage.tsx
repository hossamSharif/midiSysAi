
import React from 'react';
import { Stethoscope, CheckCircle, ChevronRight, Activity, ShieldCheck, PieChart } from 'lucide-react';

interface LandingPageProps {
  onLoginClick: () => void;
  t: (key: any) => string;
  isRTL: boolean;
}

const LandingPage: React.FC<LandingPageProps> = ({ onLoginClick, t, isRTL }) => {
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
          <a href="#pricing" className="hover:text-blue-600 transition-colors">{t('pricing')}</a>
        </div>
        <button 
          onClick={onLoginClick}
          className="px-6 py-2.5 bg-slate-900 text-white rounded-xl text-sm font-bold hover:bg-slate-800 transition-all shadow-md"
        >
          {t('login_btn')}
        </button>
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

      {/* Pricing Section */}
      <section id="pricing" className="py-24 px-6 max-w-7xl mx-auto">
        <div className="text-center mb-16">
          <h2 className="text-3xl lg:text-4xl font-black text-slate-900 mb-4">{t('pricing')}</h2>
          <p className="text-slate-500">Simple, transparent plans for clinics of all sizes.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto">
          <div className="bg-white border-2 border-blue-600 rounded-3xl p-8 shadow-xl relative overflow-hidden">
            <div className="absolute top-5 right-5 bg-blue-600 text-white px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest">{t('popular')}</div>
            <h3 className="text-2xl font-bold mb-2">{t('plan_pro')}</h3>
            <div className="flex items-baseline gap-1 mb-6">
              <span className="text-4xl font-black">{t('plan_price_pro')}</span>
              <span className="text-slate-500 text-sm">{t('plan_per_month')}</span>
            </div>
            <ul className="space-y-4 mb-8">
              <PricingItem text={t('unlimited_inv')} />
              <PricingItem text={t('up_to_doctors')} />
              <PricingItem text={t('basic_ai')} />
              <PricingItem text={t('multi_currency')} />
            </ul>
            <button
              onClick={onLoginClick}
              className="w-full py-4 bg-blue-600 text-white rounded-2xl font-bold hover:bg-blue-700 transition-all"
            >
              {t('get_started')}
            </button>
          </div>
          <div className="bg-slate-900 text-white rounded-3xl p-8 shadow-xl">
            <h3 className="text-2xl font-bold mb-2">{t('plan_enterprise')}</h3>
            <div className="flex items-baseline gap-1 mb-6">
              <span className="text-4xl font-black">{t('custom')}</span>
            </div>
            <ul className="space-y-4 mb-8 opacity-80">
              <PricingItem text={t('unlimited_everything')} />
              <PricingItem text={t('dedicated_mgr')} />
              <PricingItem text={t('custom_ai')} />
              <PricingItem text={t('api_access')} />
            </ul>
            <button className="w-full py-4 bg-white/10 text-white border border-white/20 rounded-2xl font-bold hover:bg-white/20 transition-all">
              {t('contact_sales')}
            </button>
          </div>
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

const PricingItem = ({ text }: { text: string }) => (
  <li className="flex items-center gap-3">
    <CheckCircle className="text-blue-500 shrink-0" size={18} aria-hidden="true" />
    <span className="text-sm font-medium">{text}</span>
  </li>
);

export default LandingPage;
