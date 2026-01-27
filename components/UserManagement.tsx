/**
 * T042: UserManagement.tsx updated to use Firestore for user data via ClinicContext
 */

import React, { useState } from 'react';
import { UserPlus, Mail, X, Shield, ShieldCheck, Edit2, Key, Settings } from 'lucide-react';
import { UserRole, User } from '../types';
import { useClinic } from '../contexts';

interface UserManagementProps {
  user: User;
  t: (key: any) => string;
}

const UserManagement: React.FC<UserManagementProps> = ({ user, t }) => {
  // T042: Use ClinicContext instead of state props
  const { users, settings, addUser, updateUser } = useClinic();

  // T068: Role validation - only admin can manage users
  const isAdmin = user.role === UserRole.ADMIN;

  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [showPermissionsModal, setShowPermissionsModal] = useState(false);
  const [permissionsUser, setPermissionsUser] = useState<User | null>(null);
  const [staffForm, setStaffForm] = useState<any>({ name: '', email: '', role: UserRole.RECEPTIONIST, password: '' });

  const isRTL = settings.language === 'ar';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editingUser) {
      await updateUser(editingUser.id, { ...staffForm });
    } else {
      const staff: Omit<User, 'id'> = {
        active: true,
        name: staffForm.name,
        email: staffForm.email,
        role: staffForm.role,
        password: staffForm.password
      };
      await addUser(staff);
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

  const openPermissions = (u: User) => {
    setPermissionsUser(u);
    setShowPermissionsModal(true);
  };

  const closePermissionsModal = () => {
    setShowPermissionsModal(false);
    setPermissionsUser(null);
  };

  const handlePermissionToggle = async (permission: string) => {
    if (!permissionsUser) return;

    const currentPermissions = permissionsUser.permissions || {};
    const updatedPermissions = {
      ...currentPermissions,
      [permission]: !currentPermissions[permission as keyof typeof currentPermissions]
    };

    await updateUser(permissionsUser.id, { permissions: updatedPermissions });
    setPermissionsUser({ ...permissionsUser, permissions: updatedPermissions });
  };

  const toggleStatus = async (id: string) => {
    const userToToggle = users.find(u => u.id === id);
    if (userToToggle) {
      await updateUser(id, { active: !userToToggle.active });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-bold text-slate-800">{t('staff')}</h2>
        {isAdmin && (
          <button
            onClick={() => setShowModal(true)}
            className="flex items-center gap-2 bg-blue-600 text-white px-5 py-2.5 rounded-xl font-bold shadow-lg shadow-blue-100 hover:bg-blue-700 transition-all"
          >
            <UserPlus size={20} aria-hidden="true" /> {t('staff_member')}
          </button>
        )}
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
              {users.map(u => (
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
                    {isAdmin ? (
                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => openEdit(u)}
                          className="text-slate-400 hover:text-blue-600 transition-colors"
                          aria-label={isRTL ? 'تعديل المستخدم' : 'Edit user'}
                        >
                          <Edit2 size={16} aria-hidden="true" />
                        </button>
                        {u.role === UserRole.RECEPTIONIST && (
                          <button
                            onClick={() => openPermissions(u)}
                            className="text-slate-400 hover:text-purple-600 transition-colors"
                            aria-label={isRTL ? 'إدارة الصلاحيات' : 'Manage permissions'}
                          >
                            <Settings size={16} aria-hidden="true" />
                          </button>
                        )}
                        <button
                          onClick={() => toggleStatus(u.id)}
                          className="text-xs font-bold text-blue-600 hover:underline"
                        >
                          {u.active ? (isRTL ? 'تعطيل' : 'Deactivate') : (isRTL ? 'تنشيط' : 'Activate')}
                        </button>
                      </div>
                    ) : (
                      <span className="text-xs text-slate-400">{isRTL ? 'للعرض فقط' : 'View only'}</span>
                    )}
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
      {showPermissionsModal && permissionsUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white w-full max-w-md rounded-3xl p-8 shadow-2xl space-y-6" dir={isRTL ? 'rtl' : 'ltr'}>
            <div className="flex justify-between items-center">
              <h3 className="text-xl font-bold text-slate-800">
                {isRTL ? 'إدارة صلاحيات الموظف' : 'Manage Staff Permissions'}
              </h3>
              <button type="button" onClick={closePermissionsModal} className="text-slate-400" aria-label={isRTL ? 'إغلاق' : 'Close'}>
                <X size={24} aria-hidden="true" />
              </button>
            </div>
            <div className="space-y-4">
              <div className="p-4 bg-slate-50 rounded-xl">
                <p className="text-sm font-bold text-slate-700">{permissionsUser.name}</p>
                <p className="text-xs text-slate-500">{permissionsUser.email}</p>
              </div>
              <div className="space-y-2">
                <p className="text-sm font-bold text-slate-700 mb-3">
                  {isRTL ? 'الصلاحيات الافتراضية (دائماً متاحة):' : 'Default Access (Always Available):'}
                </p>
                <div className="space-y-2 mb-4">
                  <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg border border-green-200">
                    <span className="text-sm text-green-700">{isRTL ? 'قائمة الانتظار' : 'Queue (Waiting List)'}</span>
                    <ShieldCheck size={16} className="text-green-600" />
                  </div>
                  <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg border border-green-200">
                    <span className="text-sm text-green-700">{isRTL ? 'الفواتير' : 'Invoices'}</span>
                    <ShieldCheck size={16} className="text-green-600" />
                  </div>
                </div>
                <p className="text-sm font-bold text-slate-700 mb-3 mt-6">
                  {isRTL ? 'صلاحيات إضافية (يمكن للمسؤول التحكم بها):' : 'Additional Permissions (Admin Controlled):'}
                </p>
                <div className="space-y-2">
                  {[
                    { key: 'dashboard', labelEn: 'Dashboard', labelAr: 'لوحة التحكم' },
                    { key: 'dailyAccounts', labelEn: 'Daily Accounts', labelAr: 'الحسابات اليومية' },
                    { key: 'doctors', labelEn: 'Doctors', labelAr: 'الأطباء' },
                    { key: 'expenses', labelEn: 'Expenses', labelAr: 'المصروفات' },
                    { key: 'services', labelEn: 'Services', labelAr: 'الخدمات' },
                    { key: 'users', labelEn: 'Staff Management', labelAr: 'إدارة الموظفين' },
                    { key: 'settings', labelEn: 'Settings', labelAr: 'الإعدادات' }
                  ].map((perm) => {
                    const isGranted = permissionsUser.permissions?.[perm.key as keyof typeof permissionsUser.permissions] || false;
                    return (
                      <button
                        key={perm.key}
                        onClick={() => handlePermissionToggle(perm.key)}
                        className={`w-full flex items-center justify-between p-3 rounded-lg border transition-all ${
                          isGranted
                            ? 'bg-blue-50 border-blue-200'
                            : 'bg-white border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <span className={`text-sm ${isGranted ? 'text-blue-700 font-medium' : 'text-slate-600'}`}>
                          {isRTL ? perm.labelAr : perm.labelEn}
                        </span>
                        <div className={`w-12 h-6 rounded-full transition-colors relative ${
                          isGranted ? 'bg-blue-600' : 'bg-slate-300'
                        }`}>
                          <div className={`absolute top-0.5 w-5 h-5 rounded-full bg-white transition-transform ${
                            isGranted ? (isRTL ? 'left-0.5' : 'right-0.5') : (isRTL ? 'right-0.5' : 'left-0.5')
                          }`}></div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
            <div className="flex gap-3 pt-4">
              <button
                type="button"
                onClick={closePermissionsModal}
                className="flex-1 py-4 bg-blue-600 text-white rounded-2xl font-bold shadow-lg shadow-blue-100 hover:bg-blue-700 transition-all focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
              >
                {isRTL ? 'تم' : 'Done'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserManagement;
