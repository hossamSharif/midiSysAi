
import React, { useState } from 'react';
import { 
  Stethoscope, 
  DollarSign, 
  CreditCard,
  X,
  Wallet,
  Percent,
  History,
  TrendingUp,
  ChevronRight,
  Edit2,
  Trash2,
  ArrowUpRight,
  ArrowDownRight,
  Plus,
  UserPlus,
  ExternalLink,
  Link as LinkIcon
} from 'lucide-react';
import { ClinicState, Doctor, DoctorPayment, Invoice, User, UserRole } from '../types';

interface DoctorsProps {
  state: ClinicState;
  setState: React.Dispatch<React.SetStateAction<ClinicState>>;
  user: User;
  t: (key: any) => string;
  onViewInvoice: (invoiceId: string) => void;
}

const Doctors: React.FC<DoctorsProps> = ({ state, setState, user, t, onViewInvoice }) => {
  const [showPayModal, setShowPayModal] = useState<string | null>(null);
  const [showHistoryModal, setShowHistoryModal] = useState<string | null>(null);
  const [showDoctorModal, setShowDoctorModal] = useState(false);
  const [editingDoctor, setEditingDoctor] = useState<Doctor | null>(null);
  
  const [editPayment, setEditPayment] = useState<DoctorPayment | null>(null);
  const [paymentAmount, setPaymentAmount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState<'CASH' | 'BANK'>('CASH');
  const [linkedInvoiceId, setLinkedInvoiceId] = useState<string>('');

  const [doctorForm, setDoctorForm] = useState<Partial<Doctor>>({
    name: '',
    specialization: '',
    commissionRate: 0
  });

  const isRTL = state.settings.language === 'ar';

  const handlePayout = (doctorId: string) => {
    if (paymentAmount <= 0) return;
    setState(prev => {
      const doctor = prev.doctors.find(d => d.id === doctorId);
      if (!doctor) return prev;
      
      const newPayment: DoctorPayment = {
        id: `PAY-${Date.now()}`,
        doctorId,
        amount: paymentAmount,
        date: Date.now(),
        paymentMethod,
        note: `Payout for ${doctor.name}`,
        invoiceId: linkedInvoiceId || undefined
      };

      return {
        ...prev,
        doctors: prev.doctors.map(d => d.id === doctorId ? { ...d, totalPaid: d.totalPaid + paymentAmount } : d),
        doctorPayments: [...prev.doctorPayments, newPayment],
        balanceCash: paymentMethod === 'CASH' ? prev.balanceCash - paymentAmount : prev.balanceCash,
        balanceBank: paymentMethod === 'BANK' ? prev.balanceBank - paymentAmount : prev.balanceBank
      };
    });
    setShowPayModal(null);
    setPaymentAmount(0);
    setLinkedInvoiceId('');
    setPaymentMethod('CASH');
  };

  const handleDoctorSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!doctorForm.name || !doctorForm.specialization) return;

    if (editingDoctor) {
      setState(prev => ({
        ...prev,
        doctors: prev.doctors.map(d => d.id === editingDoctor.id ? { 
          ...d, 
          name: doctorForm.name!,
          specialization: doctorForm.specialization!,
          commissionRate: doctorForm.commissionRate!
        } : d)
      }));
    } else {
      const newDoc: Doctor = {
        id: `DOC-${Date.now()}`,
        name: doctorForm.name!,
        specialization: doctorForm.specialization!,
        commissionRate: doctorForm.commissionRate!,
        totalEarned: 0,
        totalPaid: 0
      };
      setState(prev => ({
        ...prev,
        doctors: [...prev.doctors, newDoc]
      }));
    }
    setShowDoctorModal(false);
    setEditingDoctor(null);
    setDoctorForm({ name: '', specialization: '', commissionRate: 0 });
  };

  const handleDeleteDoctor = (id: string) => {
    if (confirm(isRTL ? "هل أنت متأكد من حذف هذا الطبيب؟" : "Are you sure you want to delete this doctor?")) {
      setState(prev => ({
        ...prev,
        doctors: prev.doctors.filter(d => d.id !== id)
      }));
    }
  };

  const openEditDoctor = (doctor: Doctor) => {
    setEditingDoctor(doctor);
    setDoctorForm({
      name: doctor.name,
      specialization: doctor.specialization,
      commissionRate: doctor.commissionRate
    });
    setShowDoctorModal(true);
  };

  const handleUpdatePayment = (updatedPayment: DoctorPayment) => {
    setState(prev => {
      const oldPayment = prev.doctorPayments.find(p => p.id === updatedPayment.id);
      if (!oldPayment) return prev;

      // 1. Rollback old payment balances
      let rolledCash = prev.balanceCash;
      let rolledBank = prev.balanceBank;
      if (oldPayment.paymentMethod === 'CASH') rolledCash += oldPayment.amount;
      else rolledBank += oldPayment.amount;

      // 2. Rollback doctor total paid
      const rolledDoctors = prev.doctors.map(d => 
        d.id === oldPayment.doctorId ? { ...d, totalPaid: d.totalPaid - oldPayment.amount } : d
      );

      // 3. Apply new payment balances
      let finalCash = rolledCash;
      let finalBank = rolledBank;
      if (updatedPayment.paymentMethod === 'CASH') finalCash -= updatedPayment.amount;
      else finalBank -= updatedPayment.amount;

      // 4. Apply new doctor total paid
      const finalDoctors = rolledDoctors.map(d => 
        d.id === updatedPayment.doctorId ? { ...d, totalPaid: d.totalPaid + updatedPayment.amount } : d
      );

      return {
        ...prev,
        doctorPayments: prev.doctorPayments.map(p => p.id === updatedPayment.id ? updatedPayment : p),
        doctors: finalDoctors,
        balanceCash: finalCash,
        balanceBank: finalBank
      };
    });
    setEditPayment(null);
  };

  const handleDeletePayment = (payment: DoctorPayment) => {
    if (!confirm(t('confirm_delete_payment'))) return;

    setState(prev => {
      let newCash = prev.balanceCash;
      let newBank = prev.balanceBank;
      if (payment.paymentMethod === 'CASH') newCash += payment.amount;
      else newBank += payment.amount;

      return {
        ...prev,
        doctorPayments: prev.doctorPayments.filter(p => p.id !== payment.id),
        doctors: prev.doctors.map(d => d.id === payment.doctorId ? { ...d, totalPaid: d.totalPaid - payment.amount } : d),
        balanceCash: newCash,
        balanceBank: newBank
      };
    });
  };

  const getDoctorHistory = (doctorId: string) => {
    const doctor = state.doctors.find(d => d.id === doctorId);
    if (!doctor) return [];

    const earnings = state.invoices
      .filter(inv => inv.doctorId === doctorId)
      .map(inv => ({
        id: inv.id,
        date: inv.createdAt,
        amount: (inv.netAmount * doctor.commissionRate) / 100,
        type: 'EARNING' as const,
        method: inv.paymentMethod,
        patientName: inv.patientName,
        original: undefined as DoctorPayment | undefined,
        invoiceId: undefined as string | undefined
      }));

    const payments = state.doctorPayments
      .filter(p => p.doctorId === doctorId)
      .map(p => ({
        id: p.id,
        date: p.date,
        amount: p.amount,
        type: 'PAYMENT' as const,
        method: p.paymentMethod,
        patientName: undefined as string | undefined,
        original: p,
        invoiceId: p.invoiceId
      }));

    return [...earnings, ...payments].sort((a, b) => b.date - a.date);
  };

  const doctorInvoices = (doctorId: string) => {
    return state.invoices.filter(inv => inv.doctorId === doctorId).slice().reverse();
  };

  const getDoctorName = (id?: string) => {
    if (!id) return null;
    return state.doctors.find(d => d.id === id)?.name;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
        <h2 className="text-xl font-bold text-slate-800 self-start sm:self-center">{t('doctors')}</h2>
        {user.role === UserRole.ADMIN && (
          <button 
            onClick={() => {
              setEditingDoctor(null);
              setDoctorForm({ name: '', specialization: '', commissionRate: 0 });
              setShowDoctorModal(true);
            }}
            className="flex items-center gap-2 bg-blue-600 text-white px-5 py-2.5 rounded-xl font-bold shadow-lg shadow-blue-100 hover:bg-blue-700 transition-all active:scale-95"
          >
            <UserPlus size={20} aria-hidden="true" />
            {isRTL ? "إضافة طبيب" : "Add Doctor"}
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {state.doctors.map(doctor => {
          const balance = doctor.totalEarned - doctor.totalPaid;
          return (
            <div key={doctor.id} className="bg-white rounded-3xl border border-slate-100 shadow-sm p-8 space-y-6 transition-all hover:shadow-xl hover:-translate-y-1 relative overflow-hidden group">
              <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity pointer-events-none">
                <Stethoscope size={80} className="text-blue-600" aria-hidden="true" />
              </div>

              <div className="flex items-start gap-4 relative z-10">
                <div className="w-14 h-14 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center shrink-0 shadow-inner">
                  <Stethoscope size={28} aria-hidden="true" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-start">
                    <h3 className="font-black text-xl text-slate-800 truncate leading-tight">{doctor.name}</h3>
                    {user.role === UserRole.ADMIN && (
                      <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => openEditDoctor(doctor)}
                          className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all"
                          aria-label={isRTL ? 'تعديل الطبيب' : 'Edit doctor'}
                        >
                          <Edit2 size={14} aria-hidden="true" />
                        </button>
                        <button
                          onClick={() => handleDeleteDoctor(doctor.id)}
                          className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                          aria-label={isRTL ? 'حذف الطبيب' : 'Delete doctor'}
                        >
                          <Trash2 size={14} aria-hidden="true" />
                        </button>
                      </div>
                    )}
                  </div>
                  <p className="text-sm text-slate-500 font-medium mb-2">{doctor.specialization}</p>
                  <div className="inline-flex items-center gap-1 px-3 py-1 bg-amber-50 text-amber-600 rounded-full text-[10px] font-black border border-amber-100 uppercase tracking-tighter">
                    <Percent size={10} aria-hidden="true" />
                    {t('commission_rate')}: {doctor.commissionRate}%
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                  <p className="text-[10px] text-slate-400 uppercase font-black tracking-widest mb-1">{t('earned')}</p>
                  <p className="text-lg font-black text-slate-800">{state.settings.currencySymbol}{doctor.totalEarned.toLocaleString()}</p>
                </div>
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                  <p className="text-[10px] text-slate-400 uppercase font-black tracking-widest mb-1">{t('paid')}</p>
                  <p className="text-lg font-black text-slate-800">{state.settings.currencySymbol}{doctor.totalPaid.toLocaleString()}</p>
                </div>
              </div>

              <div className="pt-6 border-t border-slate-100">
                <div className="mb-4">
                  <p className="text-[10px] text-slate-400 uppercase font-black tracking-widest mb-1">{t('outstanding')}</p>
                  <p className="text-2xl font-black text-blue-600">
                    {state.settings.currencySymbol}{balance.toLocaleString()}
                  </p>
                </div>
                <div className="flex gap-3">
                  <button 
                    onClick={() => setShowHistoryModal(doctor.id)}
                    className="flex-1 flex items-center justify-center gap-2 bg-slate-100 text-slate-600 px-4 py-3 rounded-2xl text-sm font-black hover:bg-slate-200 transition-all border border-slate-200 shadow-sm"
                  >
                    <History size={16} aria-hidden="true" />
                    {t('transaction_history')}
                  </button>
                  <button 
                    onClick={() => {
                      setPaymentAmount(balance > 0 ? balance : 0);
                      setLinkedInvoiceId('');
                      setPaymentMethod('CASH');
                      setShowPayModal(doctor.id);
                    }}
                    className="flex-1 bg-slate-900 text-white px-4 py-3 rounded-2xl text-sm font-black shadow-lg hover:bg-blue-600 transition-all active:scale-95"
                  >
                    {t('payout')}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {showDoctorModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md animate-in fade-in duration-300">
          <form onSubmit={handleDoctorSubmit} className="bg-white w-full max-w-md rounded-3xl p-8 shadow-2xl space-y-6 scale-in-center" dir={isRTL ? 'rtl' : 'ltr'}>
            <div className="flex justify-between items-center">
              <h3 className="text-xl font-black text-slate-800">
                {editingDoctor ? (isRTL ? "تعديل بيانات الطبيب" : "Edit Doctor") : (isRTL ? "إضافة طبيب جديد" : "Add New Doctor")}
              </h3>
              <button type="button" onClick={() => setShowDoctorModal(false)} className="text-slate-400 hover:text-slate-600 p-2" aria-label={isRTL ? 'إغلاق' : 'Close'}><X size={24} aria-hidden="true" /></button>
            </div>
            <div className="space-y-4">
              <div>
                <label htmlFor="doctor-name" className="block text-sm font-bold text-slate-700 mb-1.5">{isRTL ? "اسم الطبيب" : "Doctor Name"}</label>
                <input
                  id="doctor-name"
                  type="text" required
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                  value={doctorForm.name}
                  onChange={e => setDoctorForm({...doctorForm, name: e.target.value})}
                />
              </div>
              <div>
                <label htmlFor="doctor-specialization" className="block text-sm font-bold text-slate-700 mb-1.5">{isRTL ? "التخصص" : "Specialization"}</label>
                <input
                  id="doctor-specialization"
                  type="text" required
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                  value={doctorForm.specialization}
                  onChange={e => setDoctorForm({...doctorForm, specialization: e.target.value})}
                />
              </div>
              <div>
                <label htmlFor="doctor-commission" className="block text-sm font-bold text-slate-700 mb-1.5">{isRTL ? "نسبة العمولة (%)" : "Commission Rate (%)"}</label>
                <input
                  id="doctor-commission"
                  type="number" min="0" max="100" required
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                  value={doctorForm.commissionRate}
                  onChange={e => setDoctorForm({...doctorForm, commissionRate: Number(e.target.value)})}
                />
              </div>
            </div>
            <div className="flex gap-3 pt-4">
              <button type="button" onClick={() => setShowDoctorModal(false)} className="flex-1 py-4 font-black text-slate-500 hover:bg-slate-50 rounded-2xl transition-all focus:outline-none focus:ring-2 focus:ring-slate-400 focus:ring-offset-2">{t('cancel')}</button>
              <button type="submit" className="flex-1 py-4 bg-blue-600 text-white rounded-2xl font-black shadow-lg shadow-blue-100 hover:bg-blue-700 transition-all active:scale-95 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2">{t('save')}</button>
            </div>
          </form>
        </div>
      )}

      {showPayModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md animate-in fade-in duration-300">
          <div className="bg-white w-full max-w-md rounded-3xl p-8 shadow-2xl space-y-6 scale-in-center" dir={isRTL ? 'rtl' : 'ltr'}>
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-blue-100 text-blue-600 rounded-xl flex items-center justify-center">
                  <Wallet size={20} aria-hidden="true" />
                </div>
                <h3 className="text-xl font-black text-slate-800">{t('payout_process')}</h3>
              </div>
              <button onClick={() => setShowPayModal(null)} className="text-slate-400 hover:text-slate-600 p-2" aria-label={isRTL ? 'إغلاق' : 'Close'}><X size={24} aria-hidden="true" /></button>
            </div>
            
            <div className="space-y-6">
              <div>
                <label htmlFor="payment-amount" className="block text-sm font-black text-slate-700 mb-2 uppercase tracking-wide">{t('amount_to_pay')}</label>
                <div className="relative">
                  <span className={`absolute top-1/2 -translate-y-1/2 ${isRTL ? 'right-4' : 'left-4'} text-slate-400 font-bold`} aria-hidden="true">{state.settings.currencySymbol}</span>
                  <input
                    id="payment-amount"
                    type="number" autoFocus
                    className={`w-full ${isRTL ? 'pr-12 pl-4' : 'pl-12 pr-4'} py-5 bg-slate-50 border border-slate-200 rounded-2xl text-3xl font-black text-blue-600 outline-none focus:ring-4 focus:ring-blue-100 transition-all`}
                    value={paymentAmount}
                    onChange={(e) => setPaymentAmount(Number(e.target.value))}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="payment-invoice-link" className="block text-sm font-black text-slate-700 mb-2 uppercase tracking-wide">{t('link_to_invoice')}</label>
                <div className="relative">
                  <LinkIcon className={`absolute top-1/2 -translate-y-1/2 ${isRTL ? 'right-4' : 'left-4'} text-slate-400`} size={18} aria-hidden="true" />
                  <select
                    id="payment-invoice-link"
                    className={`w-full ${isRTL ? 'pr-12 pl-4' : 'pl-12 pr-4'} py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 appearance-none text-sm font-bold`}
                    value={linkedInvoiceId}
                    onChange={(e) => {
                      setLinkedInvoiceId(e.target.value);
                      if (e.target.value) {
                        const inv = state.invoices.find(i => i.id === e.target.value);
                        const doc = state.doctors.find(d => d.id === showPayModal);
                        if (inv && doc) {
                          setPaymentAmount((inv.netAmount * doc.commissionRate) / 100);
                        }
                      }
                    }}
                  >
                    <option value="">{t('no_link')}</option>
                    {doctorInvoices(showPayModal).map(inv => (
                      <option key={inv.id} value={inv.id}>
                        {inv.id} - {inv.patientName} ({state.settings.currencySymbol}{((inv.netAmount * (state.doctors.find(d => d.id === showPayModal)?.commissionRate || 0)) / 100).toLocaleString()})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-black text-slate-700 mb-3 uppercase tracking-wide">{t('payment_source')}</label>
                <div className="grid grid-cols-2 gap-3">
                  <button 
                    type="button"
                    onClick={() => setPaymentMethod('CASH')} 
                    className={`py-5 rounded-2xl border-2 flex flex-col items-center justify-center gap-2 transition-all group ${paymentMethod === 'CASH' ? 'bg-blue-600 border-blue-600 text-white shadow-lg shadow-blue-200' : 'bg-white border-slate-100 text-slate-400 hover:border-blue-200 hover:text-blue-400'}`}
                  >
                    <Wallet size={28} className={paymentMethod === 'CASH' ? 'scale-110' : ''}/>
                    <span className="text-xs font-black uppercase tracking-tighter">{t('cash')}</span>
                  </button>
                  <button 
                    type="button"
                    onClick={() => setPaymentMethod('BANK')} 
                    className={`py-5 rounded-2xl border-2 flex flex-col items-center justify-center gap-2 transition-all group ${paymentMethod === 'BANK' ? 'bg-blue-600 border-blue-600 text-white shadow-lg shadow-blue-200' : 'bg-white border-slate-100 text-slate-400 hover:border-blue-200 hover:text-blue-400'}`}
                  >
                    <CreditCard size={28} className={paymentMethod === 'BANK' ? 'scale-110' : ''}/>
                    <span className="text-xs font-black uppercase tracking-tighter">{t('bank')}</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="flex gap-3 pt-6">
              <button
                onClick={() => setShowPayModal(null)}
                className="flex-1 py-4 font-black text-slate-500 hover:bg-slate-50 rounded-2xl transition-all focus:outline-none focus:ring-2 focus:ring-slate-400 focus:ring-offset-2"
              >
                {t('cancel')}
              </button>
              <button
                onClick={() => handlePayout(showPayModal!)}
                className="flex-1 py-4 bg-blue-600 text-white rounded-2xl font-black shadow-xl shadow-blue-200 hover:bg-blue-700 transition-all active:scale-95 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
              >
                {t('confirm')}
              </button>
            </div>
          </div>
        </div>
      )}

      {showHistoryModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md animate-in fade-in duration-300">
          <div className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl p-0 overflow-hidden scale-in-center">
            <div className="bg-slate-900 p-8 text-white flex justify-between items-center">
              <div>
                <h3 className="text-2xl font-black mb-1 flex items-center gap-2">
                  <History className="text-blue-400" />
                  {t('transaction_history')}
                </h3>
                <p className="text-slate-400 text-sm font-bold uppercase tracking-widest">
                  {state.doctors.find(d => d.id === showHistoryModal)?.name}
                </p>
              </div>
              <button onClick={() => setShowHistoryModal(null)} className="text-slate-400 hover:text-white transition-colors p-2 bg-white/5 rounded-xl" aria-label={isRTL ? 'إغلاق' : 'Close'}>
                <X size={24} aria-hidden="true" />
              </button>
            </div>

            <div className="p-4 sm:p-8 max-h-[70vh] overflow-y-auto">
              <div className="space-y-4">
                {getDoctorHistory(showHistoryModal).map((item, idx) => (
                  <div key={`${item.type}-${item.id}-${idx}`} className="flex items-center gap-4 p-4 rounded-2xl border border-slate-100 hover:bg-slate-50 transition-all group">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${item.type === 'EARNING' ? 'bg-emerald-50 text-emerald-600' : 'bg-blue-50 text-blue-600'}`}>
                      {item.type === 'EARNING' ? <ArrowDownRight size={20} aria-hidden="true" /> : <ArrowUpRight size={20} aria-hidden="true" />}
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className={`text-[10px] font-black uppercase tracking-tighter px-2 py-0.5 rounded-full ${item.type === 'EARNING' ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-100 text-blue-700'}`}>
                          {item.type === 'EARNING' ? t('earnings') : t('payout')}
                        </span>
                        <span className="text-[10px] text-slate-400 font-bold">{new Date(item.date).toLocaleDateString()}</span>
                        {item.type === 'PAYMENT' && item.invoiceId && (
                           <button 
                             onClick={() => { setShowHistoryModal(null); onViewInvoice(item.invoiceId!); }}
                             className="text-[9px] font-black bg-blue-50 text-blue-600 px-1.5 py-0.5 rounded flex items-center gap-1 hover:bg-blue-600 hover:text-white transition-colors"
                           >
                             <LinkIcon size={8} aria-hidden="true" />
                             {item.invoiceId}
                           </button>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-bold text-slate-800 truncate">
                          {item.type === 'EARNING' ? `${t('patient')}: ${item.patientName}` : `${t('payout')} (${item.method})`}
                        </p>
                        {item.type === 'EARNING' && (
                          <button 
                            onClick={() => { setShowHistoryModal(null); onViewInvoice(item.id); }}
                            className="text-[10px] text-blue-600 font-black flex items-center gap-0.5 hover:underline"
                          >
                            <ExternalLink size={10} aria-hidden="true" />
                            {item.id}
                          </button>
                        )}
                      </div>
                    </div>

                    <div className={`${isRTL ? 'text-left' : 'text-right'} flex items-center gap-4`}>
                      <div className={isRTL ? 'text-left' : 'text-right'}>
                        <p className={`text-sm font-black ${item.type === 'EARNING' ? 'text-emerald-600' : 'text-blue-600'}`}>
                          {item.type === 'EARNING' ? '+' : '-'}{state.settings.currencySymbol}{item.amount.toLocaleString()}
                        </p>
                        <p className="text-[10px] font-bold text-slate-400 uppercase">{item.method}</p>
                      </div>
                      
                      {item.type === 'PAYMENT' && (
                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            onClick={() => {
                              setEditPayment(item.original as DoctorPayment);
                              setLinkedInvoiceId((item.original as DoctorPayment).invoiceId || '');
                            }}
                            className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all"
                            aria-label={isRTL ? 'تعديل الدفعة' : 'Edit payment'}
                          >
                            <Edit2 size={14} aria-hidden="true" />
                          </button>
                          <button
                            onClick={() => handleDeletePayment(item.original as DoctorPayment)}
                            className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                            aria-label={isRTL ? 'حذف الدفعة' : 'Delete payment'}
                          >
                            <Trash2 size={14} aria-hidden="true" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
                
                {getDoctorHistory(showHistoryModal).length === 0 && (
                  <div className="text-center py-20 text-slate-400">
                    <History size={48} className="mx-auto opacity-10 mb-4" />
                    <p className="italic font-medium">{isRTL ? "لا توجد عمليات مسجلة" : "No transactions recorded"}</p>
                  </div>
                )}
              </div>
            </div>

            <div className="p-6 bg-slate-50 border-t border-slate-100">
              <button 
                onClick={() => setShowHistoryModal(null)}
                className="w-full py-4 bg-white border border-slate-200 text-slate-600 font-black rounded-2xl hover:bg-slate-100 transition-all active:scale-95 shadow-sm"
              >
                {t('cancel')}
              </button>
            </div>
          </div>
        </div>
      )}

      {editPayment && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-sm animate-in fade-in duration-300">
          <form 
            onSubmit={(e) => {
              e.preventDefault();
              handleUpdatePayment({ ...editPayment, invoiceId: linkedInvoiceId || undefined });
            }} 
            className="bg-white w-full max-w-md rounded-3xl p-8 shadow-2xl space-y-6 scale-in-center" dir={isRTL ? 'rtl' : 'ltr'}
          >
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-blue-100 text-blue-600 rounded-xl flex items-center justify-center">
                  <Edit2 size={20} aria-hidden="true" />
                </div>
                <h3 className="text-xl font-black text-slate-800">{t('edit_payment')}</h3>
              </div>
              <button type="button" onClick={() => setEditPayment(null)} className="text-slate-400 hover:text-slate-600 p-2" aria-label={isRTL ? 'إغلاق' : 'Close'}><X size={24} aria-hidden="true" /></button>
            </div>
            
            <div className="space-y-6">
              <div>
                <label htmlFor="edit-payment-amount" className="block text-sm font-black text-slate-700 mb-2 uppercase tracking-wide">{t('amount')}</label>
                <div className="relative">
                  <span className={`absolute top-1/2 -translate-y-1/2 ${isRTL ? 'right-4' : 'left-4'} text-slate-400 font-bold`} aria-hidden="true">{state.settings.currencySymbol}</span>
                  <input
                    id="edit-payment-amount"
                    type="number" autoFocus
                    className={`w-full ${isRTL ? 'pr-12 pl-4' : 'pl-12 pr-4'} py-5 bg-slate-50 border border-slate-200 rounded-2xl text-3xl font-black text-blue-600 outline-none focus:ring-4 focus:ring-blue-100 transition-all`}
                    value={editPayment.amount}
                    onChange={(e) => setEditPayment({...editPayment, amount: Number(e.target.value)})}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="edit-payment-invoice-link" className="block text-sm font-black text-slate-700 mb-2 uppercase tracking-wide">{t('link_to_invoice')}</label>
                <div className="relative">
                  <LinkIcon className={`absolute top-1/2 -translate-y-1/2 ${isRTL ? 'right-4' : 'left-4'} text-slate-400`} size={18} aria-hidden="true" />
                  <select
                    id="edit-payment-invoice-link"
                    className={`w-full ${isRTL ? 'pr-12 pl-4' : 'pl-12 pr-4'} py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 appearance-none text-sm font-bold`}
                    value={linkedInvoiceId}
                    onChange={(e) => {
                      setLinkedInvoiceId(e.target.value);
                      if (e.target.value) {
                        const inv = state.invoices.find(i => i.id === e.target.value);
                        const doc = state.doctors.find(d => d.id === editPayment.doctorId);
                        if (inv && doc) {
                          setEditPayment({...editPayment, amount: (inv.netAmount * doc.commissionRate) / 100});
                        }
                      }
                    }}
                  >
                    <option value="">{t('no_link')}</option>
                    {doctorInvoices(editPayment.doctorId).map(inv => (
                      <option key={inv.id} value={inv.id}>
                        {inv.id} - {inv.patientName} ({state.settings.currencySymbol}{((inv.netAmount * (state.doctors.find(d => d.id === editPayment.doctorId)?.commissionRate || 0)) / 100).toLocaleString()})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-black text-slate-700 mb-3 uppercase tracking-wide">{t('payment_source')}</label>
                <div className="grid grid-cols-2 gap-3">
                  <button 
                    type="button"
                    onClick={() => setEditPayment({...editPayment, paymentMethod: 'CASH'})} 
                    className={`py-5 rounded-2xl border-2 flex flex-col items-center justify-center gap-2 transition-all group ${editPayment.paymentMethod === 'CASH' ? 'bg-blue-600 border-blue-600 text-white shadow-lg shadow-blue-200' : 'bg-white border-slate-100 text-slate-400 hover:border-blue-200 hover:text-blue-400'}`}
                  >
                    <Wallet size={28} aria-hidden="true" />
                    <span className="text-xs font-black uppercase tracking-tighter">{t('cash')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditPayment({...editPayment, paymentMethod: 'BANK'})}
                    className={`py-5 rounded-2xl border-2 flex flex-col items-center justify-center gap-2 transition-all group ${editPayment.paymentMethod === 'BANK' ? 'bg-blue-600 border-blue-600 text-white shadow-lg shadow-blue-200' : 'bg-white border-slate-100 text-slate-400 hover:border-blue-200 hover:text-blue-400'}`}
                  >
                    <CreditCard size={28} aria-hidden="true" />
                    <span className="text-xs font-black uppercase tracking-tighter">{t('bank')}</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="flex gap-3 pt-6">
              <button
                type="button"
                onClick={() => setEditPayment(null)}
                className="flex-1 py-4 font-black text-slate-500 hover:bg-slate-50 rounded-2xl transition-all focus:outline-none focus:ring-2 focus:ring-slate-400 focus:ring-offset-2"
              >
                {t('cancel')}
              </button>
              <button
                type="submit"
                className="flex-1 py-4 bg-blue-600 text-white rounded-2xl font-black shadow-xl shadow-blue-200 hover:bg-blue-700 transition-all active:scale-95 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
              >
                {t('save')}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default Doctors;
