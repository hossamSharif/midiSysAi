
import React, { useState } from 'react';
import { UserPlus, Mail, X, Shield, ShieldCheck, Edit2, Key } from 'lucide-react';
import { ClinicState, UserRole, User } from '../types';

const UserManagement: React.FC<{ state: ClinicState; setState: any; user: any; t: (key: any) => string }> = ({ state, setState, user, t }) => {
  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [staffForm, setStaffForm] = useState<any>({ name: '', email: '', role: UserRole.RECEPTIONIST, password: '' });

  const isRTL = state.settings.language === 'ar';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingUser) {
      setState((prev: ClinicState) => ({
        ...prev,
        users: prev.users.map(u => u.id === editingUser.id ? { ...u, ...staffForm } : u)
      }));
    } else {
      const staff: User = { 
        id: `USR-${Date.now()}`, 
        active: true, 
        ...staffForm 
      };
      setState((prev: ClinicState) => ({ ...prev, users: [...prev.users, staff] }));
    }
    closeModal();
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingUser(null);
    setStaffForm({ name: '', email: '', role: UserRole.RECEPTIONIST, password: '' });
  };

  const openEdit = (u: User) => {
    setEditingUser(u);
    setStaffForm({
      name: u.name,
      email: u.email,
      role: u.role,
      password: u.password || ''
    });
    setShowModal(true);
  };

  const toggleStatus = (id: string) => {
    setState((prev: any) => ({
      ...prev,
      users: prev.users.map((u: any) => u.id === id ? { ...u, active: !u.active } : u)
    }));
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-bold text-slate-800">{t('staff')}</h2>
        <button 
          onClick={() => setShowModal(true)} 
          className="flex items-center gap-2 bg-blue-600 text-white px-5 py-2.5 rounded-xl font-bold shadow-lg shadow-blue-100 hover:bg-blue-700 transition-all"
        >
          <UserPlus size={20} aria-hidden="true" /> {t('staff_member')}
        </button>
      </div>
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50 border-b border-slate-100">
              <tr>
                <th className={`px-6 py-4 text-xs font-bold uppercase text-slate-500 ${isRTL ? 'text-right' : ''}`}>{t('staff_name')}</th>
                <th className={`px-6 py-4 text-xs font-bold uppercase text-slate-500 ${isRTL ? 'text-right' : ''}`}>{t('role')}</th>
                <th className={`px-6 py-4 text-xs font-bold uppercase text-slate-500 ${isRTL ? 'text-right' : ''}`}>{t('status')}</th>
                <th className={`px-6 py-4 text-xs font-bold uppercase text-slate-500 ${isRTL ? 'text-right' : ''}`}>{t('action')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {state.users.map(u => (
                <tr key={u.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-xs font-black text-slate-500 uppercase">
                        {u.name[0]}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-800 truncate">{u.name}</p>
                        <p className="text-xs text-slate-500 truncate">{u.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-1.5">
                      {u.role === UserRole.ADMIN ? <ShieldCheck size={14} className="text-blue-600" aria-hidden="true" /> : <Shield size={14} className="text-slate-400" aria-hidden="true" />}
                      <span className={`text-xs font-bold uppercase ${u.role === UserRole.ADMIN ? 'text-blue-600' : 'text-slate-500'}`}>{u.role}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-1 rounded-full text-[10px] font-black uppercase ${u.active ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'}`}>
                      {u.active ? t('approved') : t('pending')}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => openEdit(u)}
                        className="text-slate-400 hover:text-blue-600 transition-colors"
                        aria-label={isRTL ? 'تعديل المستخدم' : 'Edit user'}
                      >
                        <Edit2 size={16} aria-hidden="true" />
                      </button>
                      <button 
                        onClick={() => toggleStatus(u.id)}
                        className="text-xs font-bold text-blue-600 hover:underline"
                      >
                        {u.active ? (isRTL ? 'تعطيل' : 'Deactivate') : (isRTL ? 'تنشيط' : 'Activate')}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <form onSubmit={handleSubmit} className="bg-white w-full max-w-md rounded-3xl p-8 shadow-2xl space-y-6" dir={isRTL ? 'rtl' : 'ltr'}>
            <div className="flex justify-between items-center">
              <h3 className="text-xl font-bold text-slate-800">{editingUser ? t('edit_staff') : t('staff_member')}</h3>
              <button type="button" onClick={closeModal} className="text-slate-400" aria-label={isRTL ? 'إغلاق' : 'Close'}><X size={24} aria-hidden="true" /></button>
            </div>
            <div className="space-y-4">
              <div>
                <label htmlFor="staff-name" className="block text-sm font-bold text-slate-700 mb-1">{t('staff_name')}</label>
                <input
                  id="staff-name"
                  type="text" required
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl outline-none focus:ring-2 focus:ring-blue-500"
                  value={staffForm.name}
                  onChange={e=>setStaffForm({...staffForm, name: e.target.value})}
                />
              </div>
              <div>
                <label htmlFor="staff-email" className="block text-sm font-bold text-slate-700 mb-1">{t('email')}</label>
                <input
                  id="staff-email"
                  type="email" required
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl outline-none focus:ring-2 focus:ring-blue-500"
                  value={staffForm.email}
                  onChange={e=>setStaffForm({...staffForm, email: e.target.value})}
                />
              </div>
              <div>
                <label htmlFor="staff-password" className="block text-sm font-bold text-slate-700 mb-1">{t('password')}</label>
                <div className="relative">
                  <Key size={16} className={`absolute top-1/2 -translate-y-1/2 ${isRTL ? 'right-4' : 'left-4'} text-slate-400`} aria-hidden="true" />
                  <input
                    id="staff-password"
                    type="password" required
                    className={`w-full ${isRTL ? 'pr-11' : 'pl-11'} px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl outline-none focus:ring-2 focus:ring-blue-500`}
                    value={staffForm.password}
                    onChange={e=>setStaffForm({...staffForm, password: e.target.value})}
                  />
                </div>
              </div>
              <div>
                <label htmlFor="staff-role" className="block text-sm font-bold text-slate-700 mb-1">{t('role')}</label>
                <select
                  id="staff-role"
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl outline-none focus:ring-2 focus:ring-blue-500"
                  value={staffForm.role}
                  onChange={e=>setStaffForm({...staffForm, role: e.target.value as UserRole})}
                >
                  <option value={UserRole.RECEPTIONIST}>{UserRole.RECEPTIONIST}</option>
                  <option value={UserRole.ADMIN}>{UserRole.ADMIN}</option>
                </select>
              </div>
            </div>
            <div className="flex gap-3 pt-4">
              <button type="button" onClick={closeModal} className="flex-1 py-4 font-bold text-slate-500 hover:bg-slate-50 rounded-2xl transition-all focus:outline-none focus:ring-2 focus:ring-slate-400 focus:ring-offset-2">{t('cancel')}</button>
              <button type="submit" className="flex-1 py-4 bg-blue-600 text-white rounded-2xl font-bold shadow-lg shadow-blue-100 hover:bg-blue-700 transition-all focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2">{t('save')}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default UserManagement;
