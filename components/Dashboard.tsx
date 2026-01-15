
import React, { useState, useEffect, useMemo } from 'react';
import {
  TrendingUp,
  Wallet,
  CreditCard,
  Users,
  ChevronRight,
  ArrowUpRight,
  ArrowDownRight,
  Sparkles,
  FileText,
  Clock
} from 'lucide-react';
import {
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area
} from 'recharts';
import { User, UserRole, QueueStatus } from '../types';
import { getFinancialInsights } from '../services/gemini';
import { useClinic } from '../contexts';
import { Timestamp } from 'firebase/firestore';

// Helper to convert Firestore Timestamp or number to Date
const toDate = (value: Timestamp | number | any): Date => {
  if (value instanceof Timestamp) {
    return value.toDate();
  }
  if (typeof value === 'number') {
    return new Date(value);
  }
  if (value && typeof value.seconds === 'number') {
    return new Date(value.seconds * 1000);
  }
  return new Date();
};

interface DashboardProps {
  user: User;
  t: (key: any) => string;
}

/**
 * T035: Dashboard reads from ClinicContext (Firestore-backed)
 */
const Dashboard: React.FC<DashboardProps> = ({ user, t }) => {
  // T035: Use ClinicContext instead of state props
  const { invoices, expenses, queue, settings } = useClinic();

  const [aiInsight, setAiInsight] = useState<string>(t('analyzing'));
  const [loadingInsight, setLoadingInsight] = useState(true);

  // Memoize state-like object for getFinancialInsights compatibility
  const stateForInsights = useMemo(() => ({
    invoices,
    expenses,
    queue,
    settings,
    doctors: [],
    services: [],
    doctorPayments: [],
    users: [],
    expenseCategories: [],
    balanceCash: 0,
    balanceBank: 0,
  }), [invoices, expenses, queue, settings]);

  useEffect(() => {
    const fetchInsight = async () => {
      setLoadingInsight(true);
      const insight = await getFinancialInsights(stateForInsights);
      setAiInsight(insight);
      setLoadingInsight(false);
    };
    fetchInsight();
  }, [stateForInsights]);

  const totalRevenue = invoices.reduce((acc, inv) => acc + inv.netAmount, 0);
  const totalExpenses = expenses.filter(e => e.approved).reduce((acc, e) => acc + e.amount, 0);
  const netProfit = totalRevenue - totalExpenses;
  const waitingPatients = queue.filter(q => q.status === QueueStatus.WAITING).length;

  const chartData = Array.from({ length: 7 }).map((_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const dayStr = d.toLocaleDateString(settings.language === 'ar' ? 'ar-EG' : 'en-US', { weekday: 'short' });
    const dayRev = invoices
      .filter(inv => toDate(inv.createdAt).toDateString() === d.toDateString())
      .reduce((acc, inv) => acc + inv.netAmount, 0);
    return { name: dayStr, revenue: dayRev };
  });

  const isRTL = settings.language === 'ar';

  const colorMap: Record<string, string> = {
    'bg-blue-600': 'text-blue-600',
    'bg-emerald-500': 'text-emerald-500',
    'bg-amber-500': 'text-amber-500',
    'bg-purple-600': 'text-purple-600',
  };

  const StatCard = ({ title, value, icon: Icon, color }: any) => (
    <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-all">
      <div className="flex justify-between items-start mb-4">
        <div className={`p-3 rounded-xl ${color} bg-opacity-10`}>
          <Icon className={colorMap[color] || 'text-slate-600'} size={24} aria-hidden="true" />
        </div>
      </div>
      <div>
        <p className="text-slate-500 text-sm font-medium">{title}</p>
        <h3 className="text-2xl font-bold text-slate-800 mt-1">
          {typeof value === 'number' && !title.includes(t('invoices')) && !title.includes(t('waiting_patients'))
            ? `${settings.currencySymbol} ${value.toLocaleString()}`
            : value.toLocaleString()}
        </h3>
      </div>
    </div>
  );

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {user.role === UserRole.ADMIN && (
        <div className="bg-gradient-to-r from-blue-600 to-indigo-700 rounded-2xl p-6 text-white shadow-lg relative overflow-hidden">
          <div className="relative z-10">
            <div className="flex items-center gap-2 mb-2">
              <Sparkles size={18} className="text-yellow-300 fill-yellow-300" aria-hidden="true" />
              <h4 className="font-bold tracking-wide uppercase text-xs opacity-80">{t('ai_analysis')}</h4>
            </div>
            <p className={`text-lg leading-relaxed ${loadingInsight ? 'animate-pulse' : ''}`}>
              {aiInsight}
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard title={t('revenue')} value={totalRevenue} icon={TrendingUp} color="bg-blue-600" />
        <StatCard title={t('profit')} value={netProfit} icon={Wallet} color="bg-emerald-500" />
        <StatCard title={t('invoices')} value={invoices.length} icon={FileText} color="bg-amber-500" />
        <StatCard title={t('waiting_patients')} value={waitingPatients} icon={Clock} color="bg-purple-600" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
          <h3 className="text-lg font-bold text-slate-800 mb-6">{t('revenue')}</h3>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.1}/>
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} dy={10} reversed={isRTL} />
                <YAxis axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} orientation={isRTL ? 'right' : 'left'} />
                <Tooltip 
                  contentStyle={{ border: 'none', borderRadius: '1rem', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', textAlign: isRTL ? 'right' : 'left', direction: isRTL ? 'rtl' : 'ltr' }}
                />
                <Area type="monotone" dataKey="revenue" stroke="#2563eb" strokeWidth={3} fillOpacity={1} fill="url(#colorRevenue)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
          <h3 className="text-lg font-bold text-slate-800 mb-6">{t('recent')}</h3>
          <div className="space-y-4">
            {invoices.slice(-5).reverse().map((inv) => (
              <div key={inv.id} className="flex items-center gap-4 p-3 rounded-xl hover:bg-slate-50 transition-colors cursor-pointer">
                <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center shrink-0">
                  <FileText className="text-slate-400" size={20} aria-hidden="true" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-slate-800 truncate">{inv.patientName}</p>
                  <p className="text-xs text-slate-500">{toDate(inv.createdAt).toLocaleDateString()}</p>
                </div>
                <div className={isRTL ? 'text-left' : 'text-right'}>
                  <p className="text-sm font-bold text-slate-800">{settings.currencySymbol}{inv.netAmount.toLocaleString()}</p>
                </div>
              </div>
            ))}
            {invoices.length === 0 && (
              <div className="text-center py-10">
                <p className="text-slate-400 text-sm italic">{isRTL ? 'لا توجد فواتير حديثة' : 'No recent invoices'}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
