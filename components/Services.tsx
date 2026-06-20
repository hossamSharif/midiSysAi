/**
 * T037: Services.tsx updated to use Firestore CRUD via ClinicContext
 */

import React, { useState } from 'react';
import { Plus, Trash2, Edit2, Activity, X, Stethoscope, Loader2, AlertCircle } from 'lucide-react';
import { Service, User, UserRole } from '../types';
import { useClinic } from '../contexts';

interface ServicesProps {
  user: User;
  t: (key: any) => string;
}

const Services: React.FC<ServicesProps> = ({ user, t }) => {
  // T037: Use ClinicContext instead of state props
  const { services, doctors, settings, addService, updateService, deleteService: removeService } = useClinic();

  // T068: Role validation - only admin can add/delete services
  const isAdmin = user.role === UserRole.ADMIN;

  const [showModal, setShowModal] = useState(false);
  const [editingService, setEditingService] = useState<Service | null>(null);
  const [newService, setNewService] = useState<Partial<Service>>({ name: '', description: '', price: 0, doctorId: '' });
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const isRTL = settings.language === 'ar';

  const openEditService = (service: Service) => {
    setEditingService(service);
    setNewService({ name: service.name, description: service.description, price: service.price, doctorId: service.doctorId || '' });
    setSubmitError(null);
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const serviceData = {
        name: newService.name || '',
        description: newService.description || '',
        price: newService.price || 0,
        ...(newService.doctorId ? { doctorId: newService.doctorId } : {}),
      };
      let success: boolean;
      if (editingService) {
        success = await updateService(editingService.id, serviceData);
      } else {
        success = await addService(serviceData);
      }
      if (success) {
        setShowModal(false);
        setEditingService(null);
        setNewService({ name: '', description: '', price: 0, doctorId: '' });
      } else {
        setSubmitError(isRTL ? 'فشل في حفظ الخدمة. حاول مرة أخرى.' : 'Failed to save service. Please try again.');
      }
    } catch {
      setSubmitError(isRTL ? 'حدث خطأ غير متوقع.' : 'An unexpected error occurred.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm(isRTL ? "هل أنت متأكد من حذف هذه الخدمة؟" : "Are you sure you want to delete this service?")) {
      const success = await removeService(id);
      if (!success) {
        console.error('[Services] Failed to delete service:', id);
      }
    }
  };

  const getDoctorName = (id?: string) => {
    if (!id) return null;
    return doctors.find(d => d.id === id)?.name;
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-bold text-slate-800">{t('services')}</h2>
        {isAdmin && (
          <button
            onClick={() => { setEditingService(null); setNewService({ name: '', description: '', price: 0, doctorId: '' }); setSubmitError(null); setShowModal(true); }}
            className="flex items-center gap-2 bg-blue-600 text-white px-5 py-2.5 rounded-xl font-bold shadow-lg shadow-blue-100 hover:bg-blue-700 transition-all"
          >
            <Plus size={20} aria-hidden="true" /> {t('new_service')}
          </button>
        )}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {services.map(s => (
          <div key={s.id} className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm relative group hover:shadow-md transition-all">
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center shrink-0">
                <Activity size={20} aria-hidden="true" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-bold text-slate-800 truncate">{s.name}</h3>
                <p className="text-sm text-slate-500 mt-1 line-clamp-2">{s.description}</p>

                {s.doctorId && (
                  <div className="mt-3 flex items-center gap-1.5 px-2 py-1 bg-slate-50 border border-slate-100 rounded-lg w-fit">
                    <Stethoscope size={12} className="text-slate-400" aria-hidden="true" />
                    <span className="text-[10px] font-bold text-slate-600 truncate max-w-[120px]">
                      {getDoctorName(s.doctorId)}
                    </span>
                  </div>
                )}

                <div className="flex items-baseline gap-1 mt-4">
                  <span className="text-2xl font-black text-blue-600">{settings.currencySymbol}{s.price.toLocaleString()}</span>
                </div>
              </div>
            </div>
            {isAdmin && (
              <div className={`absolute top-4 ${isRTL ? 'left-4' : 'right-4'} opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1`}>
                <button
                  onClick={() => openEditService(s)}
                  className="p-2 text-blue-400 hover:bg-blue-50 rounded-lg"
                  aria-label={isRTL ? 'تعديل الخدمة' : 'Edit service'}
                >
                  <Edit2 size={18} aria-hidden="true" />
                </button>
                <button
                  onClick={() => handleDelete(s.id)}
                  className="p-2 text-red-400 hover:bg-red-50 rounded-lg"
                  aria-label={isRTL ? 'حذف الخدمة' : 'Delete service'}
                >
                  <Trash2 size={18} aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <form onSubmit={handleSubmit} className="bg-white w-full max-w-md rounded-3xl p-8 shadow-2xl space-y-6" dir={isRTL ? 'rtl' : 'ltr'}>
            <div className="flex justify-between items-center">
              <h3 className="text-xl font-bold text-slate-800">{editingService ? (isRTL ? 'تعديل الخدمة' : 'Edit Service') : t('new_service')}</h3>
              <button type="button" onClick={() => { setShowModal(false); setEditingService(null); }} className="text-slate-400" aria-label={isRTL ? 'إغلاق' : 'Close'}><X size={24} aria-hidden="true" /></button>
            </div>
            <div className="space-y-4">
              <div>
                <label htmlFor="service-name" className="block text-sm font-bold text-slate-700 mb-1">{isRTL ? 'اسم الخدمة' : 'Service Name'}</label>
                <input
                  id="service-name"
                  type="text" required
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl outline-none focus:ring-2 focus:ring-blue-500"
                  value={newService.name}
                  onChange={e=>setNewService({...newService, name: e.target.value})}
                />
              </div>
              <div>
                <label htmlFor="service-price" className="block text-sm font-bold text-slate-700 mb-1">{t('price')}</label>
                <input
                  id="service-price"
                  type="number" required
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl outline-none focus:ring-2 focus:ring-blue-500"
                  value={newService.price}
                  onChange={e=>setNewService({...newService, price: Number(e.target.value)})}
                />
              </div>
              <div>
                <label htmlFor="service-doctor" className="block text-sm font-bold text-slate-700 mb-1">{t('link_doctor')}</label>
                <div className="relative">
                  <Stethoscope className={`absolute top-1/2 -translate-y-1/2 ${isRTL ? 'right-4' : 'left-4'} text-slate-400`} size={16} aria-hidden="true" />
                  <select
                    id="service-doctor"
                    className={`w-full ${isRTL ? 'pr-11' : 'pl-11'} px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 appearance-none`}
                    value={newService.doctorId}
                    onChange={e=>setNewService({...newService, doctorId: e.target.value})}
                  >
                    <option value="">{t('shared_service')}</option>
                    {doctors.map(d => (
                      <option key={d.id} value={d.id}>{d.name}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label htmlFor="service-description" className="block text-sm font-bold text-slate-700 mb-1">{t('description')} (Optional)</label>
                <textarea
                  id="service-description"
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 h-24"
                  value={newService.description}
                  onChange={e=>setNewService({...newService, description: e.target.value})}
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
              <button type="button" onClick={() => { setShowModal(false); setEditingService(null); }} disabled={submitting} className="flex-1 py-4 font-bold text-slate-500 hover:bg-slate-50 rounded-2xl transition-all focus:outline-none focus:ring-2 focus:ring-slate-400 focus:ring-offset-2">{t('cancel')}</button>
              <button type="submit" disabled={submitting} className="flex-1 py-4 bg-blue-600 text-white rounded-2xl font-bold shadow-lg shadow-blue-100 hover:bg-blue-700 transition-all focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2">
                {submitting && <Loader2 size={18} className="animate-spin" aria-hidden="true" />}
                {t('save')}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default Services;
