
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
  CreditCard
} from 'lucide-react';
import { ClinicState, Expense, UserRole } from '../types';

interface ExpensesProps {
  state: ClinicState;
  setState: React.Dispatch<React.SetStateAction<ClinicState>>;
  user: any;
  t: (key: any) => string;
}

const Expenses: React.FC<ExpensesProps> = ({ state, setState, user, t }) => {
  const [showForm, setShowForm] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [expenseForm, setExpenseForm] = useState<Partial<Expense>>({ 
    description: '', 
    amount: 0, 
    category: state.expenseCategories[0] || 'miscellaneous',
    date: Date.now(),
    paymentMethod: 'CASH'
  });

  const isRTL = state.settings.language === 'ar';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!expenseForm.amount || !expenseForm.description) return;

    setState(prev => {
      let updatedCash = prev.balanceCash;
      let updatedBank = prev.balanceBank;
      
      if (editingExpense) {
        // Rollback old approved amount
        if (editingExpense.approved) {
           if (editingExpense.paymentMethod === 'BANK') {
             updatedBank += editingExpense.amount;
           } else {
             updatedCash += editingExpense.amount;
           }
        }
        
        const updatedExp: Expense = {
          ...editingExpense,
          description: expenseForm.description!,
          amount: expenseForm.amount!,
          category: expenseForm.category!,
          date: expenseForm.date || Date.now(),
          paymentMethod: expenseForm.paymentMethod || 'CASH'
        };

        // Apply new amount if approved
        if (updatedExp.approved) {
          if (updatedExp.paymentMethod === 'BANK') {
            updatedBank -= updatedExp.amount;
          } else {
            updatedCash -= updatedExp.amount;
          }
        }

        return {
          ...prev,
          expenses: prev.expenses.map(e => e.id === editingExpense.id ? updatedExp : e),
          balanceCash: updatedCash,
          balanceBank: updatedBank
        };
      } else {
        // Create mode
        const expense: Expense = {
          id: `EXP-${Date.now()}`,
          description: expenseForm.description!,
          amount: expenseForm.amount!,
          category: expenseForm.category!,
          date: expenseForm.date || Date.now(),
          approved: user.role === UserRole.ADMIN,
          addedBy: user.name,
          paymentMethod: expenseForm.paymentMethod || 'CASH'
        };
        
        if (expense.approved) {
          if (expense.paymentMethod === 'BANK') {
            updatedBank -= expense.amount;
          } else {
            updatedCash -= expense.amount;
          }
        }

        return {
          ...prev,
          expenses: [...prev.expenses, expense],
          balanceCash: updatedCash,
          balanceBank: updatedBank
        };
      }
    });

    setShowForm(false);
    setEditingExpense(null);
    setExpenseForm({ 
      description: '', 
      amount: 0, 
      category: state.expenseCategories[0] || 'miscellaneous',
      date: Date.now(),
      paymentMethod: 'CASH'
    });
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

  const handleApprove = (id: string) => {
    setState(prev => {
      const exp = prev.expenses.find(e => e.id === id);
      if (!exp || exp.approved) return prev;
      
      const isBank = exp.paymentMethod === 'BANK';
      return {
        ...prev,
        expenses: prev.expenses.map(e => e.id === id ? { ...e, approved: true } : e),
        balanceCash: isBank ? prev.balanceCash : prev.balanceCash - exp.amount,
        balanceBank: isBank ? prev.balanceBank - exp.amount : prev.balanceBank
      };
    });
  };

  const handleDelete = (id: string) => {
    if (confirm(isRTL ? "هل أنت متأكد من حذف هذا المصروف؟" : "Are you sure you want to delete this expense?")) {
      setState(prev => {
        const exp = prev.expenses.find(e => e.id === id);
        if (!exp) return prev;
        
        const adj = exp.approved ? exp.amount : 0;
        const isBank = exp.paymentMethod === 'BANK';
        
        return {
          ...prev,
          expenses: prev.expenses.filter(e => e.id !== id),
          balanceCash: isBank ? prev.balanceCash : prev.balanceCash + adj,
          balanceBank: isBank ? prev.balanceBank + adj : prev.balanceBank
        };
      });
    }
  };

  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategoryName.trim()) return;
    if (state.expenseCategories.includes(newCategoryName.trim().toLowerCase())) {
        alert(isRTL ? "الفئة موجودة بالفعل" : "Category already exists");
        return;
    }
    setState(prev => ({
      ...prev,
      expenseCategories: [...prev.expenseCategories, newCategoryName.trim().toLowerCase()]
    }));
    setNewCategoryName('');
  };

  const handleDeleteCategory = (cat: string) => {
    if (confirm(isRTL ? `هل أنت متأكد من حذف فئة "${cat}"؟` : `Are you sure you want to delete category "${cat}"?`)) {
      setState(prev => ({
        ...prev,
        expenseCategories: prev.expenseCategories.filter(c => c !== cat)
      }));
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
                category: state.expenseCategories[0] || 'miscellaneous',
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
        {state.expenses.slice().sort((a,b) => b.date - a.date).map(exp => (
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
                <p className="text-lg font-black text-slate-800">{state.settings.currencySymbol}{exp.amount.toLocaleString()}</p>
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
        {state.expenses.length === 0 && (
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
              <button type="button" onClick={() => { setShowForm(false); setEditingExpense(null); }} className="text-slate-400 p-2 hover:bg-slate-50 rounded-lg" aria-label={isRTL ? 'إغلاق' : 'Close'}><X size={24} aria-hidden="true" /></button>
            </div>
            <div className="space-y-4">
              <div>
                <label htmlFor="expense-description" className="block text-sm font-bold text-slate-700 mb-1">{t('description')}</label>
                <input
                  id="expense-description"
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
                    {state.expenseCategories.map(c => <option key={c} value={c}>{t(c as any) || c}</option>)}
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
            <div className="flex gap-3 pt-4">
              <button type="button" onClick={() => { setShowForm(false); setEditingExpense(null); }} className="flex-1 py-4 font-bold text-slate-500 hover:bg-slate-50 rounded-2xl transition-all focus:outline-none focus:ring-2 focus:ring-slate-400 focus:ring-offset-2">{t('cancel')}</button>
              <button type="submit" className="flex-1 py-4 bg-blue-600 text-white rounded-2xl font-bold shadow-lg shadow-blue-100 hover:bg-blue-700 transition-all active:scale-95 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2">{t('save')}</button>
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
              {state.expenseCategories.map(cat => (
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
