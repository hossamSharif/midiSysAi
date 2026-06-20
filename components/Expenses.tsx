/**
 * T039: Expenses.tsx updated to use Firestore CRUD via ClinicContext
 */

import React, { useState } from 'react';
import {
  Plus,
  Trash2,
  CheckCircle,
  DollarSign,
  X,
  FileText,
  Settings,
  Edit2,
  Calendar,
  Wallet,
  CreditCard,
  Loader2,
  AlertCircle
} from 'lucide-react';
import { Expense, UserRole, User } from '../types';
import { useClinic } from '../contexts';

interface ExpensesProps {
  user: User;
  t: (key: any) => string;
}

const Expenses: React.FC<ExpensesProps> = ({ user, t }) => {
  // T039: Use ClinicContext instead of state props
  const {
    expenses,
    expenseCategories,
    settings,
    addExpenseAtomic,
    approveExpenseAtomic,
    updateExpenseAtomic,
    deleteExpenseAtomic,
    addExpenseCategory,
    deleteExpenseCategory,
  } = useClinic();

  const [showForm, setShowForm] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [expenseForm, setExpenseForm] = useState<Partial<Expense>>({
    description: '',
    amount: 0,
    category: expenseCategories[0] || 'miscellaneous',
    date: Date.now(),
    paymentMethod: 'CASH'
  });

  const isRTL = settings.language === 'ar';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Get form values - check React state first, fallback to DOM for automation compatibility
    const form = e.target as HTMLFormElement;
    const descriptionInput = form.querySelector('#expense-description') as HTMLInputElement;
    const amountInput = form.querySelector('#expense-amount') as HTMLInputElement;

    const description = expenseForm.description || descriptionInput?.value || '';
    const amount = expenseForm.amount || Number(amountInput?.value) || 0;

    if (!amount || !description) return;

    // Guard against double-submit while the atomic write is in flight (prevents duplicates)
    if (isSaving) return;
    setIsSaving(true);
    setSubmitError('');

    try {
      let success: boolean;
      if (editingExpense) {
        const updatedExp: Partial<Expense> = {
          description: description,
          amount: amount,
          category: expenseForm.category!,
          date: expenseForm.date || Date.now(),
          paymentMethod: expenseForm.paymentMethod || 'CASH'
        };

        // Single atomic batch write: update expense + rollback old balance + apply new balance
        success = await updateExpenseAtomic(editingExpense, updatedExp);
      } else {
        // Create mode
        const expense: Omit<Expense, 'id'> = {
          description: description,
          amount: amount,
          category: expenseForm.category!,
          date: expenseForm.date || Date.now(),
          approved: user.role === UserRole.ADMIN,
          addedBy: user.name,
          paymentMethod: expenseForm.paymentMethod || 'CASH'
        };

        // Single atomic batch write: create expense + deduct balance (if approved)
        success = await addExpenseAtomic(expense);
      }

      if (!success) {
        // Keep the modal open so the user can retry without losing their input
        setSubmitError(t('save_failed'));
        return;
      }

      setShowForm(false);
      setEditingExpense(null);
      setExpenseForm({
        description: '',
        amount: 0,
        category: expenseCategories[0] || 'miscellaneous',
        date: Date.now(),
        paymentMethod: 'CASH'
      });
    } catch {
      setSubmitError(t('save_failed'));
    } finally {
      setIsSaving(false);
    }
  };

  const handleEdit = (exp: Expense) => {
    setEditingExpense(exp);
    setExpenseForm({
      description: exp.description,
      amount: exp.amount,
      category: exp.category,
      date: exp.date,
      paymentMethod: exp.paymentMethod || 'CASH'
    });
    setShowForm(true);
  };

  const handleApprove = async (id: string) => {
    const exp = expenses.find(e => e.id === id);
    if (!exp || exp.approved) return;

    // Single atomic batch write: approve expense + deduct balance
    await approveExpenseAtomic(exp);
  };

  const handleDelete = async (id: string) => {
    if (confirm(isRTL ? "هل أنت متأكد من حذف هذا المصروف؟" : "Are you sure you want to delete this expense?")) {
      const exp = expenses.find(e => e.id === id);
      if (!exp) return;

      // Single atomic batch write: delete expense + rollback balance (if approved)
      await deleteExpenseAtomic(exp);
    }
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategoryName.trim()) return;
    if (expenseCategories.includes(newCategoryName.trim().toLowerCase())) {
      alert(isRTL ? "الفئة موجودة بالفعل" : "Category already exists");
      return;
    }
    await addExpenseCategory(newCategoryName.trim().toLowerCase());
    setNewCategoryName('');
  };

  const handleDeleteCategory = async (cat: string) => {
    if (confirm(isRTL ? `هل أنت متأكد من حذف فئة "${cat}"؟` : `Are you sure you want to delete category "${cat}"?`)) {
      await deleteExpenseCategory(cat);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
        <h2 className="text-xl font-bold text-slate-800 self-start sm:self-center">{t('expenses')}</h2>
        <div className="flex gap-2 w-full sm:w-auto">
          {user.role === UserRole.ADMIN && (
            <button
              onClick={() => setShowCategoryModal(true)}
              className="flex-1 sm:flex-none flex items-center justify-center gap-2 bg-slate-100 text-slate-600 px-4 py-2.5 rounded-xl font-bold hover:bg-slate-200 transition-all border border-slate-200"
            >
              <Settings size={18} aria-hidden="true" />
              <span className="hidden md:inline">{t('manage_categories')}</span>
            </button>
          )}
          <button
            onClick={() => {
              setEditingExpense(null);
              setExpenseForm({
                description: '',
                amount: 0,
                category: expenseCategories[0] || 'miscellaneous',
                date: Date.now(),
                paymentMethod: 'CASH'
              });
              setShowForm(true);
            }}
            className="flex-1 sm:flex-none flex items-center justify-center gap-2 bg-blue-600 text-white px-5 py-2.5 rounded-xl font-bold shadow-lg shadow-blue-100 hover:bg-blue-700 transition-all"
          >
            <Plus size={20} aria-hidden="true" />
            {t('add_expense')}
          </button>
        </div>
      </div>

      <div className="space-y-4">
        {expenses.slice().sort((a,b) => b.date - a.date).map(exp => (
          <div key={exp.id} className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex items-center justify-between hover:shadow-md transition-all group">
            <div className="flex items-center gap-4">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${exp.approved ? 'bg-green-50 text-green-600' : 'bg-amber-50 text-amber-600'}`}>
                {exp.paymentMethod === 'BANK' ? <CreditCard size={20} aria-hidden="true" /> : <Wallet size={20} aria-hidden="true" />}
              </div>
              <div className="min-w-0">
                <h4 className="font-bold text-slate-800 truncate">{exp.description}</h4>
                <p className="text-xs text-slate-500">
                  {t(exp.category as any) || exp.category} • {new Date(exp.date).toLocaleDateString()} • <span className="uppercase">{t(exp.paymentMethod?.toLowerCase() as any) || exp.paymentMethod}</span>
                </p>
              </div>
            </div>
            <div className="flex items-center gap-6">
              <div className={isRTL ? 'text-left' : 'text-right'}>
                <p className="text-lg font-black text-slate-800">{settings.currencySymbol}{exp.amount.toLocaleString()}</p>
                <span className={`text-[10px] font-bold uppercase ${exp.approved ? 'text-green-500' : 'text-amber-500'}`}>
                  {exp.approved ? t('approved') : t('pending')}
                </span>
              </div>
              <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                {user.role === UserRole.ADMIN && !exp.approved && (
                  <button onClick={() => handleApprove(exp.id)} className="p-2 text-green-500 hover:bg-green-50 rounded-lg transition-colors" title={t('approve')} aria-label={isRTL ? 'موافقة' : 'Approve'}>
                    <CheckCircle size={20} aria-hidden="true" />
                  </button>
                )}
                <button onClick={() => handleEdit(exp)} className="p-2 text-blue-400 hover:bg-blue-50 rounded-lg transition-colors" aria-label={isRTL ? 'تعديل' : 'Edit'}>
                  <Edit2 size={20} aria-hidden="true" />
                </button>
                <button onClick={() => handleDelete(exp.id)} className="p-2 text-red-400 hover:bg-red-50 rounded-lg transition-colors" aria-label={isRTL ? 'حذف' : 'Delete'}>
                  <Trash2 size={20} aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        ))}
        {expenses.length === 0 && (
          <div className="text-center py-20 bg-white rounded-3xl border border-dashed border-slate-200">
            <FileText className="mx-auto text-slate-200 mb-4" size={48} aria-hidden="true" />
            <p className="text-slate-400 font-medium italic">{isRTL ? "لا توجد مصروفات مسجلة بعد" : "No expenses recorded yet"}</p>
          </div>
        )}
      </div>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <form onSubmit={handleSubmit} className="bg-white w-full max-w-md rounded-3xl p-8 shadow-2xl space-y-6 scale-in-center" dir={isRTL ? 'rtl' : 'ltr'}>
            <div className="flex justify-between items-center">
              <h3 className="text-xl font-bold text-slate-800">{editingExpense ? t('edit_expense') : t('add_expense')}</h3>
              <button type="button" disabled={isSaving} onClick={() => { setShowForm(false); setEditingExpense(null); setSubmitError(''); }} className="text-slate-400 p-2 hover:bg-slate-50 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed" aria-label={isRTL ? 'إغلاق' : 'Close'}><X size={24} aria-hidden="true" /></button>
            </div>
            <div className="space-y-4">
              <div>
                <label htmlFor="expense-description" className="block text-sm font-bold text-slate-700 mb-1">{t('description')}</label>
                <input
                  id="expense-description"
                  data-testid="expense-description"
                  type="text" required
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                  value={expenseForm.description}
                  onChange={e=>setExpenseForm({...expenseForm, description: e.target.value})}
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="expense-amount" className="block text-sm font-bold text-slate-700 mb-1">{t('amount')}</label>
                  <input
                    id="expense-amount"
                    data-testid="expense-amount"
                    type="number" required
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                    value={expenseForm.amount}
                    onChange={e=>setExpenseForm({...expenseForm, amount: Number(e.target.value)})}
                  />
                </div>
                <div>
                  <label htmlFor="expense-category" className="block text-sm font-bold text-slate-700 mb-1">{t('category')}</label>
                  <select
                    id="expense-category"
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 transition-all appearance-none"
                    value={expenseForm.category}
                    onChange={e=>setExpenseForm({...expenseForm, category: e.target.value})}
                  >
                    {expenseCategories.map(c => <option key={c} value={c}>{t(c as any) || c}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-3 uppercase tracking-wide">{isRTL ? 'طريقة الدفع' : 'Payment Method'}</label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setExpenseForm({...expenseForm, paymentMethod: 'CASH'})}
                    className={`py-3 rounded-xl border flex flex-col items-center justify-center gap-1 transition-all ${expenseForm.paymentMethod === 'CASH' ? 'bg-blue-600 border-blue-600 text-white shadow-lg shadow-blue-200' : 'bg-white border-slate-200 text-slate-500 hover:border-blue-200 hover:text-blue-500'}`}
                  >
                    <Wallet size={20} aria-hidden="true" />
                    <span className="text-[10px] font-black uppercase tracking-tight">{t('cash')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setExpenseForm({...expenseForm, paymentMethod: 'BANK'})}
                    className={`py-3 rounded-xl border flex flex-col items-center justify-center gap-1 transition-all ${expenseForm.paymentMethod === 'BANK' ? 'bg-blue-600 border-blue-600 text-white shadow-lg shadow-blue-200' : 'bg-white border-slate-200 text-slate-500 hover:border-blue-200 hover:text-blue-500'}`}
                  >
                    <CreditCard size={20} aria-hidden="true" />
                    <span className="text-[10px] font-black uppercase tracking-tight">{t('bank')}</span>
                  </button>
                </div>
              </div>
              <div>
                <label htmlFor="expense-date" className="block text-sm font-bold text-slate-700 mb-1 flex items-center gap-2">
                  <Calendar size={14} className="text-slate-400" aria-hidden="true" />
                  {t('date')}
                </label>
                <input
                  id="expense-date"
                  type="date" required
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                  value={new Date(expenseForm.date || Date.now()).toISOString().split('T')[0]}
                  onChange={e => setExpenseForm({...expenseForm, date: new Date(e.target.value).getTime()})}
                />
              </div>
            </div>
            {submitError && (
              <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">
                <AlertCircle size={16} className="shrink-0" aria-hidden="true" />
                {submitError}
              </div>
            )}
            <div className="flex gap-3 pt-4">
              <button type="button" disabled={isSaving} onClick={() => { setShowForm(false); setEditingExpense(null); setSubmitError(''); }} className="flex-1 py-4 font-bold text-slate-500 hover:bg-slate-50 rounded-2xl transition-all focus:outline-none focus:ring-2 focus:ring-slate-400 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed">{t('cancel')}</button>
              <button type="submit" data-testid="expense-save" disabled={isSaving} className="flex-1 py-4 bg-blue-600 text-white rounded-2xl font-bold shadow-lg shadow-blue-100 hover:bg-blue-700 transition-all active:scale-95 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2">{isSaving ? <><Loader2 size={18} className="animate-spin" aria-hidden="true" /> {t('saving')}</> : t('save')}</button>
            </div>
          </form>
        </div>
      )}

      {showCategoryModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white w-full max-w-md rounded-3xl p-8 shadow-2xl space-y-6 scale-in-center" dir={isRTL ? 'rtl' : 'ltr'}>
            <div className="flex justify-between items-center">
              <h3 className="text-xl font-bold text-slate-800">{t('manage_categories')}</h3>
              <button onClick={() => setShowCategoryModal(false)} className="text-slate-400 p-2 hover:bg-slate-50 rounded-lg" aria-label={isRTL ? 'إغلاق' : 'Close'}><X size={24} aria-hidden="true" /></button>
            </div>

            <form onSubmit={handleAddCategory} className="flex gap-2">
              <label htmlFor="new-category-name" className="sr-only">{t('category_name')}</label>
              <input
                id="new-category-name"
                type="text"
                placeholder={t('category_name')}
                className="flex-1 px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
              />
              <button
                type="submit"
                className="bg-blue-600 text-white p-3 rounded-xl hover:bg-blue-700 transition-all shadow-md shadow-blue-100 active:scale-95"
                aria-label={isRTL ? 'إضافة فئة' : 'Add category'}
              >
                <Plus size={20} aria-hidden="true" />
              </button>
            </form>

            <div className="space-y-2 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
              {expenseCategories.map(cat => (
                <div key={cat} className="flex justify-between items-center p-3 bg-slate-50 rounded-xl border border-slate-100 group hover:border-blue-200 transition-all">
                  <span className="text-sm font-bold text-slate-700 uppercase tracking-tight">{t(cat as any) || cat}</span>
                  <button
                    onClick={() => handleDeleteCategory(cat)}
                    className="text-red-400 hover:text-red-600 p-2 opacity-0 group-hover:opacity-100 transition-opacity"
                    aria-label={isRTL ? 'حذف الفئة' : 'Delete category'}
                  >
                    <Trash2 size={16} aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>

            <div className="pt-4">
              <button
                onClick={() => setShowCategoryModal(false)}
                className="w-full py-4 font-bold text-slate-500 hover:bg-slate-50 rounded-2xl transition-all"
              >
                {t('confirm')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Expenses;
