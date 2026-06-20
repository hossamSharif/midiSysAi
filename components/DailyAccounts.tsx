/**
 * T040: DailyAccounts.tsx updated to read from ClinicContext (Firestore-backed)
 */

import React, { useState, useMemo } from 'react';
import {
  Calendar,
  ArrowUpRight,
  ArrowDownRight,
  Wallet,
  CreditCard,
  FileText,
  User,
  DollarSign,
  Filter,
  ChevronDown,
  ChevronUp,
  Download,
  Clock,
  TrendingUp,
  ChevronRight
} from 'lucide-react';
import { Invoice, Expense, DoctorPayment } from '../types';
import { useClinic } from '../contexts';

interface DailyAccountsProps {
  t: (key: any) => string;
  onViewInvoice: (id: string) => void;
}

type TransactionType = 'INFLOW' | 'OUTFLOW';
type SourceType = 'INVOICE' | 'EXPENSE' | 'PAYOUT';

interface UnifiedTransaction {
  id: string;
  date: number;
  amount: number;
  description: string;
  type: TransactionType;
  source: SourceType;
  method: 'CASH' | 'BANK';
  patientOrDoctor?: string;
  originalId: string;
}

const DailyAccounts: React.FC<DailyAccountsProps> = ({ t, onViewInvoice }) => {
  // T040: Use ClinicContext instead of state props
  const { invoices, expenses, doctorPayments, doctors, settings, balanceCash, balanceBank } = useClinic();

  const [dateRange, setDateRange] = useState<{ start: string; end: string }>({
    start: new Date().toISOString().split('T')[0],
    end: new Date().toISOString().split('T')[0]
  });
  const [period, setPeriod] = useState<'today' | 'yesterday' | 'last_7_days' | 'last_30_days' | 'custom'>('today');

  const isRTL = settings.language === 'ar';

  const handlePeriodChange = (p: typeof period) => {
    setPeriod(p);
    const end = new Date();
    const start = new Date();

    if (p === 'today') {
      // already set
    } else if (p === 'yesterday') {
      start.setDate(end.getDate() - 1);
      end.setDate(end.getDate() - 1);
    } else if (p === 'last_7_days') {
      start.setDate(end.getDate() - 7);
    } else if (p === 'last_30_days') {
      start.setDate(end.getDate() - 30);
    } else {
      return; // handle custom via date inputs
    }

    setDateRange({
      start: start.toISOString().split('T')[0],
      end: end.toISOString().split('T')[0]
    });
  };

  const filteredTransactions = useMemo(() => {
    const startTime = new Date(dateRange.start).setHours(0, 0, 0, 0);
    const endTime = new Date(dateRange.end).setHours(23, 59, 59, 999);

    const invoiceTransactions: UnifiedTransaction[] = invoices
      .filter(inv => inv.createdAt >= startTime && inv.createdAt <= endTime && inv.status === 'PAID')
      .map(inv => ({
        id: `TX-INV-${inv.id}`,
        date: inv.createdAt,
        amount: inv.netAmount,
        description: `${t('invoices')}: ${inv.id}`,
        type: 'INFLOW',
        source: 'INVOICE',
        method: inv.paymentMethod,
        patientOrDoctor: inv.patientName,
        originalId: inv.id
      }));

    const expenseTransactions: UnifiedTransaction[] = expenses
      .filter(exp => exp.date >= startTime && exp.date <= endTime && exp.approved)
      .map(exp => ({
        id: `TX-EXP-${exp.id}`,
        date: exp.date,
        amount: exp.amount,
        description: `${t('expenses')}: ${exp.description}`,
        type: 'OUTFLOW',
        source: 'EXPENSE',
        method: exp.paymentMethod || 'CASH',
        originalId: exp.id
      }));

    const payoutTransactions: UnifiedTransaction[] = doctorPayments
      .filter(p => p.date >= startTime && p.date <= endTime)
      .map(p => ({
        id: `TX-PAY-${p.id}`,
        date: p.date,
        amount: p.amount,
        description: `${t('payout')}: ${p.id}`,
        type: 'OUTFLOW',
        source: 'PAYOUT',
        method: p.paymentMethod,
        patientOrDoctor: doctors.find(d => d.id === p.doctorId)?.name,
        originalId: p.id
      }));

    return [...invoiceTransactions, ...expenseTransactions, ...payoutTransactions].sort((a, b) => b.date - a.date);
  }, [invoices, expenses, doctorPayments, doctors, dateRange, t]);

  const summary = useMemo(() => {
    let inflow = 0;
    let outflow = 0;
    filteredTransactions.forEach(tx => {
      if (tx.type === 'INFLOW') inflow += tx.amount;
      else outflow += tx.amount;
    });
    return { inflow, outflow, net: inflow - outflow };
  }, [filteredTransactions]);

  const colorMap: Record<string, string> = {
    'bg-emerald-500': 'text-emerald-500',
    'bg-red-500': 'text-red-500',
    'bg-blue-600': 'text-blue-600',
    'bg-amber-500': 'text-amber-500',
    'bg-purple-600': 'text-purple-600',
  };

  const StatCard = ({ title, value, icon: Icon, color, subValue }: any) => (
    <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm flex flex-col justify-between">
      <div className="flex justify-between items-start mb-2">
        <div className={`p-3 rounded-2xl ${color} bg-opacity-10 ${colorMap[color] || 'text-slate-600'}`}>
          <Icon size={24} aria-hidden="true" />
        </div>
      </div>
      <div>
        <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest">{title}</p>
        <h3 className={`text-2xl font-black ${summary.net < 0 && title === t('net_cash_flow') ? 'text-red-600' : 'text-slate-800'}`}>
          {settings.currencySymbol}{value.toLocaleString()}
        </h3>
        {subValue && <p className="text-xs text-slate-500 font-bold mt-1">{subValue}</p>}
      </div>
    </div>
  );

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Print-only header with clinic info */}
      <div className="hidden print:block print:mb-6">
        <div className="flex items-center gap-3 mb-2">
          {settings.logoUrl ? (
            <img src={settings.logoUrl} alt="" className="w-10 h-10 rounded-xl object-contain" />
          ) : (
            <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center">
              <FileText className="text-white w-6 h-6" />
            </div>
          )}
          <span className="text-xl font-black tracking-tight">{settings.clinicName || 'Medisys Clinic'}</span>
        </div>
        <div className="text-sm text-slate-500 space-y-0.5 mb-4">
          {settings.clinicAddress && <p>{settings.clinicAddress}</p>}
          {settings.clinicPhone && <p>{settings.clinicPhone}</p>}
          {settings.clinicEmail && <p>{settings.clinicEmail}</p>}
        </div>
        <h2 className="text-lg font-black text-slate-800 border-b border-slate-200 pb-2">
          {t('daily_accounts')} - {dateRange.start} {isRTL ? 'إلى' : 'to'} {dateRange.end}
        </h2>
      </div>

      {/* Date Filters */}
      <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-6 print:hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center">
              <Filter size={20} aria-hidden="true" />
            </div>
            <h3 className="text-lg font-black text-slate-800">{t('period')}</h3>
          </div>
          <div className="flex flex-wrap gap-2">
            {(['today', 'yesterday', 'last_7_days', 'last_30_days'] as const).map(p => (
              <button
                key={p}
                onClick={() => handlePeriodChange(p)}
                className={`px-4 py-2 rounded-xl text-xs font-black transition-all ${period === p ? 'bg-blue-600 text-white shadow-lg shadow-blue-200' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'}`}
              >
                {t(p as any)}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-slate-50">
          <div>
            <label htmlFor="daily-start-date" className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">{t('start_date')}</label>
            <div className="relative">
              <Calendar className={`absolute top-1/2 -translate-y-1/2 ${isRTL ? 'right-4' : 'left-4'} text-slate-400`} size={18} aria-hidden="true" />
              <input
                id="daily-start-date"
                type="date"
                className={`w-full ${isRTL ? 'pr-12' : 'pl-12'} pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-bold outline-none focus:ring-2 focus:ring-blue-500`}
                value={dateRange.start}
                onChange={(e) => { setDateRange(prev => ({ ...prev, start: e.target.value })); setPeriod('custom'); }}
              />
            </div>
          </div>
          <div>
            <label htmlFor="daily-end-date" className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">{t('end_date')}</label>
            <div className="relative">
              <Calendar className={`absolute top-1/2 -translate-y-1/2 ${isRTL ? 'right-4' : 'left-4'} text-slate-400`} size={18} aria-hidden="true" />
              <input
                id="daily-end-date"
                type="date"
                className={`w-full ${isRTL ? 'pr-12' : 'pl-12'} pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-bold outline-none focus:ring-2 focus:ring-blue-500`}
                value={dateRange.end}
                onChange={(e) => { setDateRange(prev => ({ ...prev, end: e.target.value })); setPeriod('custom'); }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6">
        <StatCard title={t('revenue')} value={summary.inflow} icon={ArrowUpRight} color="bg-emerald-500" />
        <StatCard title={t('total_outflow')} value={summary.outflow} icon={ArrowDownRight} color="bg-red-500" />
        <StatCard title={t('net_cash_flow')} value={summary.net} icon={TrendingUp} color="bg-blue-600" />
        <StatCard title={t('cash_balance')} value={balanceCash} icon={Wallet} color="bg-amber-500" subValue={t('cash')} />
        <StatCard title={t('bank_balance')} value={balanceBank} icon={CreditCard} color="bg-purple-600" subValue={t('bank')} />
      </div>

      {/* Ledger Table */}
      <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-sm overflow-hidden">
        <div className="p-8 border-b border-slate-50 flex justify-between items-center">
          <h3 className="text-xl font-black text-slate-800">{t('all_transactions')}</h3>
          <button onClick={() => window.print()} className="flex items-center gap-2 text-sm font-bold text-blue-600 hover:underline print:hidden">
            <Download size={18} aria-hidden="true" />
            {isRTL ? 'تصدير التقرير' : 'Export Report'}
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50">
              <tr>
                <th className={`px-8 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest ${isRTL ? 'text-right' : ''}`}>{t('date')}</th>
                <th className={`px-8 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest ${isRTL ? 'text-right' : ''}`}>{t('description')}</th>
                <th className={`px-8 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest ${isRTL ? 'text-right' : ''}`}>{t('type')}</th>
                <th className={`px-8 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest ${isRTL ? 'text-right' : ''}`}>{isRTL ? 'الوسيلة' : 'Method'}</th>
                <th className={`px-8 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest ${isRTL ? 'text-right' : ''}`}>{t('amount')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {filteredTransactions.map((tx) => (
                <tr key={tx.id} className="group hover:bg-slate-50 transition-colors">
                  <td className="px-8 py-5">
                    <p className="text-sm font-bold text-slate-700">{new Date(tx.date).toLocaleDateString()}</p>
                    <p className="text-[10px] text-slate-400 font-black">{new Date(tx.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                  </td>
                  <td className="px-8 py-5">
                    <div className="flex items-center gap-3">
                      <div className={`p-2 rounded-lg ${tx.type === 'INFLOW' ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'}`}>
                        {tx.source === 'INVOICE' && <FileText size={16} aria-hidden="true" />}
                        {tx.source === 'EXPENSE' && <DollarSign size={16} aria-hidden="true" />}
                        {tx.source === 'PAYOUT' && <User size={16} aria-hidden="true" />}
                      </div>
                      <div>
                        <p className="text-sm font-black text-slate-800">{tx.description}</p>
                        {tx.patientOrDoctor && <p className="text-[10px] text-slate-400 font-bold uppercase">{tx.patientOrDoctor}</p>}
                      </div>
                      {tx.source === 'INVOICE' && (
                        <button
                          onClick={() => onViewInvoice(tx.originalId)}
                          className="opacity-0 group-hover:opacity-100 transition-opacity p-1 bg-blue-50 text-blue-600 rounded hover:bg-blue-600 hover:text-white"
                          aria-label={isRTL ? 'عرض الفاتورة' : 'View invoice'}
                        >
                          <ChevronRight size={14} className={isRTL ? 'rotate-180' : ''} aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </td>
                  <td className="px-8 py-5">
                    <span className={`px-2 py-0.5 rounded-lg text-[9px] font-black uppercase tracking-tight ${tx.type === 'INFLOW' ? 'bg-emerald-100 text-emerald-600' : 'bg-red-100 text-red-600'}`}>
                      {tx.type === 'INFLOW' ? (isRTL ? 'دخل' : 'Inflow') : (isRTL ? 'خرج' : 'Outflow')}
                    </span>
                  </td>
                  <td className="px-8 py-5">
                    <div className="flex items-center gap-2">
                       {tx.method === 'CASH' ? <Wallet size={14} className="text-amber-500" aria-hidden="true" /> : <CreditCard size={14} className="text-purple-500" aria-hidden="true" />}
                       <span className="text-xs font-bold text-slate-600 uppercase">{t(tx.method.toLowerCase() as any)}</span>
                    </div>
                  </td>
                  <td className="px-8 py-5">
                    <p className={`text-sm font-black ${tx.type === 'INFLOW' ? 'text-emerald-600' : 'text-red-600'}`}>
                      {tx.type === 'INFLOW' ? '+' : '-'}{settings.currencySymbol}{tx.amount.toLocaleString()}
                    </p>
                  </td>
                </tr>
              ))}
              {filteredTransactions.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-8 py-20 text-center">
                    <Clock size={48} className="mx-auto text-slate-200 mb-4" aria-hidden="true" />
                    <p className="text-slate-400 italic font-medium">{isRTL ? "لا توجد عمليات في هذه الفترة" : "No transactions found for this period"}</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default DailyAccounts;
