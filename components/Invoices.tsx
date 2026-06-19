/**
 * T038: Invoices.tsx updated to use Firestore CRUD via ClinicContext
 */

import React, { useState, useMemo, useRef } from 'react';
import {
  Plus,
  Search,
  Download,
  X,
  MinusCircle,
  FileText,
  User,
  Stethoscope,
  Calendar,
  CreditCard,
  Hash,
  Trash2,
  Edit2,
  CheckSquare,
  Square,
  AlertCircle,
  MoreVertical,
  DollarSign,
  Filter,
  MessageSquare,
  Phone,
  Paperclip,
  Loader2
} from 'lucide-react';
import { Invoice, InvoiceAttachment, User as UserType, UserRole, Doctor, QueueItem, QueueStatus, PriorityLevel } from '../types';
import { useClinic, useAuth } from '../contexts';
import { Timestamp } from 'firebase/firestore';
import type { CommissionEntry } from '../services/firebase';
import { uploadInvoiceAttachment, deleteInvoiceAttachment } from '../services/firebase';

// Helper to convert Firestore Timestamp or number to Date
const toDate = (value: Timestamp | number | any): Date => {
  if (value instanceof Timestamp) {
    return value.toDate();
  }
  if (typeof value === 'number') {
    return new Date(value);
  }
  if (value && typeof value.seconds === 'number') {
    // Handle serialized Timestamp object
    return new Date(value.seconds * 1000);
  }
  return new Date();
};

const MAX_ATTACHMENTS = 10;

// Normalize an invoice's attachments to an array, upgrading a legacy single-image
// invoice into a one-item gallery for transparent backward compatibility.
const getAttachments = (inv?: Partial<Invoice> | null): InvoiceAttachment[] =>
  inv?.attachments ?? (inv?.attachmentUrl ? [{ url: inv.attachmentUrl, path: inv.attachmentPath || '' }] : []);

interface InvoicesProps {
  user: UserType;
  t: (key: any) => string;
  viewInvoice: Invoice | null;
  setViewInvoice: (inv: Invoice | null) => void;
}

const Invoices: React.FC<InvoicesProps> = ({ user, t, viewInvoice, setViewInvoice }) => {
  // T038: Use ClinicContext instead of state props
  const {
    invoices,
    doctors,
    services,
    settings,
    addInvoiceAtomic,
    updateInvoiceAtomic,
    deleteInvoiceAtomic,
  } = useClinic();

  const [showModal, setShowModal] = useState(false);
  const [editInvoice, setEditInvoice] = useState<Invoice | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'PAID' | 'UNPAID'>('all');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [newInvoice, setNewInvoice] = useState<Partial<Invoice>>({
    patientName: '',
    patientPhone: '',
    doctorId: '',
    services: [],
    paymentMethod: 'CASH',
    status: 'PAID',
    comments: '',
    createdAt: Date.now()
  });
  // Priority for the waiting-list entry created alongside a new invoice
  const [newPriority, setNewPriority] = useState<PriorityLevel>(PriorityLevel.NORMAL);
  const [validationErrors, setValidationErrors] = useState<{doctor?: string; services?: string}>({});
  // Attachment upload flow (mirrors the clinic-logo upload in SettingsTab)
  const [isUploadingAttachment, setIsUploadingAttachment] = useState(false);
  const [attachmentError, setAttachmentError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { user: authUser } = useAuth();
  const clinicId = authUser?.clinicId;

  const isRTL = settings.language === 'ar';
  const isAdmin = user.role === UserRole.ADMIN;

  const filteredInvoices = useMemo(() => {
    return invoices.filter(inv => {
      const matchesSearch = inv.patientName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            inv.id.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesStatus = statusFilter === 'all' || inv.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [invoices, searchTerm, statusFilter]);

  const handleSelectAll = () => {
    if (selectedIds.size === filteredInvoices.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredInvoices.map(i => i.id)));
    }
  };

  const toggleSelect = (id: string) => {
    const next = new Set(selectedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedIds(next);
  };

  const handleAddService = (serviceId: string, isEdit: boolean = false) => {
    const service = services.find(s => s.id === serviceId);
    if (!service) return;

    // Clear services validation error when adding a service
    if (validationErrors.services) {
      setValidationErrors(prev => ({...prev, services: undefined}));
    }

    const servicePayload = {
      serviceId: service.id,
      serviceName: service.name,
      price: service.price,
      discount: 0,
      doctorId: service.doctorId
    };

    if (isEdit && editInvoice) {
      setEditInvoice({
        ...editInvoice,
        services: [...editInvoice.services, servicePayload]
      });
    } else {
      setNewInvoice(prev => ({
        ...prev,
        services: [...(prev.services || []), servicePayload]
      }));
    }
  };

  const removeService = (index: number, isEdit: boolean = false) => {
    if (isEdit && editInvoice) {
      setEditInvoice({
        ...editInvoice,
        services: editInvoice.services.filter((_, i) => i !== index)
      });
    } else {
      setNewInvoice(prev => ({
        ...prev,
        services: prev.services?.filter((_, i) => i !== index)
      }));
    }
  };

  const updateDiscount = (index: number, discount: number, isEdit: boolean = false) => {
    const val = Math.max(0, discount);
    if (isEdit && editInvoice) {
      const updated = [...editInvoice.services];
      updated[index] = { ...updated[index], discount: val };
      setEditInvoice({ ...editInvoice, services: updated });
    } else {
      setNewInvoice(prev => {
        const updatedServices = [...(prev.services || [])];
        updatedServices[index] = { ...updatedServices[index], discount: val };
        return { ...prev, services: updatedServices };
      });
    }
  };

  const updateServicePrice = (index: number, price: number, isEdit: boolean = false) => {
    const val = Math.max(0, price);
    if (isEdit && editInvoice) {
      const updated = [...editInvoice.services];
      updated[index] = { ...updated[index], price: val };
      setEditInvoice({ ...editInvoice, services: updated });
    } else {
      setNewInvoice(prev => {
        const updatedServices = [...(prev.services || [])];
        updatedServices[index] = { ...updatedServices[index], price: val };
        return { ...prev, services: updatedServices };
      });
    }
  };

  const buildCommissions = (invoice: { services: Invoice['services']; doctorId: string }, doctorsList: Doctor[]): CommissionEntry[] => {
    const earningsMap: Record<string, number> = {};

    invoice.services.forEach(s => {
      const netItem = s.price - s.discount;
      const targetDoctorId = s.doctorId || invoice.doctorId;
      const targetDoctor = doctorsList.find(d => d.id === targetDoctorId);

      if (targetDoctor) {
        const commission = (netItem * targetDoctor.commissionRate) / 100;
        earningsMap[targetDoctorId] = (earningsMap[targetDoctorId] || 0) + commission;
      }
    });

    return Object.entries(earningsMap).map(([doctorId, amount]) => ({
      doctorId,
      amount,
    }));
  };

  const handleDeleteInvoice = async (invoice: Invoice) => {
    if (!confirm(t('confirm_delete_invoice'))) return;

    const commissions = buildCommissions(invoice, doctors);
    await deleteInvoiceAtomic(invoice, commissions);
  };

  const handleUpdateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editInvoice || !editInvoice.doctorId || !editInvoice.services.length) return;

    const original = invoices.find(inv => inv.id === editInvoice.id);
    if (!original) return;

    const mainDoctor = doctors.find(d => d.id === editInvoice.doctorId);
    if (!mainDoctor) return;

    const subTotal = editInvoice.services.reduce((acc, s) => acc + s.price, 0);
    const discountTotal = editInvoice.services.reduce((acc, s) => acc + s.discount, 0);
    const netAmount = subTotal - discountTotal;

    const updatedFields: Partial<Invoice> = {
      patientName: editInvoice.patientName,
      doctorId: editInvoice.doctorId,
      doctorName: mainDoctor.name,
      services: editInvoice.services,
      totalAmount: subTotal,
      discountTotal: discountTotal,
      netAmount: netAmount,
      paymentMethod: editInvoice.paymentMethod,
      status: editInvoice.status,
      comments: editInvoice.comments,
      createdAt: editInvoice.createdAt,
      // Persist attachments ([] clears all on the server); scrub legacy single fields.
      attachments: getAttachments(editInvoice),
      attachmentUrl: '',
      attachmentPath: '',
    };

    const oldCommissions = buildCommissions(original, doctors);
    const newCommissions = buildCommissions({ ...editInvoice, ...updatedFields } as Invoice, doctors);

    await updateInvoiceAtomic(editInvoice.id, updatedFields, oldCommissions, newCommissions, original);

    setEditInvoice(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validate required fields and show error messages
    const errors: {doctor?: string; services?: string} = {};
    if (!newInvoice.doctorId) {
      errors.doctor = isRTL ? 'يرجى اختيار الطبيب' : 'Please select a doctor';
    }
    if (!newInvoice.services?.length) {
      errors.services = isRTL ? 'يرجى إضافة خدمة واحدة على الأقل' : 'Please add at least one service';
    }

    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      return;
    }

    setValidationErrors({});

    const mainDoctor = doctors.find(d => d.id === newInvoice.doctorId);
    const subTotal = (newInvoice.services || []).reduce((acc, s) => acc + s.price, 0);
    const discountTotal = (newInvoice.services || []).reduce((acc, s) => acc + s.discount, 0);
    const netAmount = subTotal - discountTotal;

    const invoice: Omit<Invoice, 'id'> = {
      patientName: newInvoice.patientName || 'Walk-in',
      patientPhone: newInvoice.patientPhone || '',
      doctorId: newInvoice.doctorId,
      doctorName: mainDoctor?.name || '',
      services: (newInvoice.services || []).map(s => {
        const service: any = {
          serviceId: s.serviceId,
          serviceName: s.serviceName,
          price: s.price,
          discount: s.discount,
        };
        if (s.doctorId) service.doctorId = s.doctorId;
        return service;
      }),
      totalAmount: subTotal,
      discountTotal: discountTotal,
      netAmount: netAmount,
      paymentMethod: (newInvoice.paymentMethod || 'CASH') as any,
      status: (newInvoice.status || 'PAID') as any,
      comments: newInvoice.comments || '',
      createdAt: newInvoice.createdAt || Date.now(),
      receptionistId: user.id
    };

    // Attach uploaded images, if any (omit when empty — Firestore rejects undefined)
    const attachments = getAttachments(newInvoice);
    if (attachments.length) invoice.attachments = attachments;

    // Build the waiting-list entry created atomically with the invoice.
    // Creating an invoice is the only way a patient joins the waiting list.
    const queueItem: Omit<QueueItem, 'id'> = {
      patientName: invoice.patientName,
      patientPhone: invoice.patientPhone,
      doctorId: invoice.doctorId,
      doctorName: invoice.doctorName,
      status: QueueStatus.WAITING,
      priority: newPriority,
      checkInTime: Date.now(),
    };

    // Single atomic batch write: invoice + doctor commissions + balance + queue entry
    const commissions = buildCommissions(invoice as Invoice, doctors);
    await addInvoiceAtomic(invoice, commissions, queueItem);

    setShowModal(false);
    setNewInvoice({ patientName: '', patientPhone: '', doctorId: '', services: [], paymentMethod: 'CASH', status: 'PAID', comments: '', createdAt: Date.now(), attachments: [] });
    setNewPriority(PriorityLevel.NORMAL);
    setAttachmentError('');
    setValidationErrors({});
  };

  const getDoctorName = (id?: string) => {
    if (!id) return null;
    return doctors.find(d => d.id === id)?.name;
  };

  // Persist the updated attachment list onto the active form state (edit or create).
  const setAttachments = (attachments: InvoiceAttachment[]) => {
    if (editInvoice) {
      setEditInvoice({ ...editInvoice, attachments });
    } else {
      setNewInvoice({ ...newInvoice, attachments });
    }
  };

  // Upload one or more invoice attachment images. Uploads on select (like the logo
  // upload in SettingsTab) so the URLs are ready when the invoice is saved.
  const handleAttachmentUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;

    if (!clinicId) {
      setAttachmentError(isRTL ? 'لا يوجد عيادة محددة.' : 'No clinic selected.');
      return;
    }

    const current = getAttachments(editInvoice ?? newInvoice);
    const remainingSlots = MAX_ATTACHMENTS - current.length;
    if (remainingSlots <= 0) {
      setAttachmentError(t('attachment_limit'));
      setTimeout(() => setAttachmentError(''), 5000);
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    const hitLimit = files.length > remainingSlots;
    const toUpload = files.slice(0, remainingSlots);

    setAttachmentError('');
    setIsUploadingAttachment(true);
    try {
      const uploaded: InvoiceAttachment[] = [];
      let errorMsg = '';
      for (const file of toUpload) {
        const result = await uploadInvoiceAttachment(clinicId, file, settings.language);
        if (result.success && result.url && result.path) {
          uploaded.push({ url: result.url, path: result.path });
        } else {
          errorMsg = result.error || (isRTL ? 'فشل رفع بعض الصور.' : 'Some images failed to upload.');
        }
      }

      if (uploaded.length) setAttachments([...current, ...uploaded]);
      if (!errorMsg && hitLimit) errorMsg = t('attachment_limit');
      if (errorMsg) {
        setAttachmentError(errorMsg);
        setTimeout(() => setAttachmentError(''), 5000);
      }
    } catch (error) {
      console.error('Attachment upload failed:', error);
      setAttachmentError(isRTL ? 'فشل رفع الصورة.' : 'Failed to upload image.');
      setTimeout(() => setAttachmentError(''), 5000);
    } finally {
      setIsUploadingAttachment(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleAttachmentRemove = async (path: string) => {
    if (path) await deleteInvoiceAttachment(path);
    const current = getAttachments(editInvoice ?? newInvoice);
    setAttachments(current.filter(a => a.path !== path));
  };

  return (
    <div className="space-y-6 pb-20">
      <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto flex-1">
          <div className="relative flex-1 md:max-w-96">
            <label htmlFor="invoice-search" className="sr-only">{isRTL ? 'البحث في الفواتير' : 'Search invoices'}</label>
            <Search className={`absolute ${isRTL ? 'right-3' : 'left-3'} top-1/2 -translate-y-1/2 text-slate-400`} size={18} aria-hidden="true" />
            <input
              id="invoice-search"
              type="text"
              placeholder={isRTL ? "ابحث بالاسم أو الرقم..." : "Search by name or ID..."}
              className={`w-full ${isRTL ? 'pr-10' : 'pl-10'} pr-4 py-2.5 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none shadow-sm transition-all`}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="relative min-w-[140px]">
            <label htmlFor="status-filter" className="sr-only">{isRTL ? 'فلترة حسب الحالة' : 'Filter by status'}</label>
            <Filter className={`absolute top-1/2 -translate-y-1/2 ${isRTL ? 'right-3' : 'left-3'} text-slate-400`} size={16} aria-hidden="true" />
            <select
              id="status-filter"
              className={`w-full ${isRTL ? 'pr-10' : 'pl-10'} pr-4 py-2.5 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none shadow-sm transition-all appearance-none font-bold text-sm text-slate-700`}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
            >
              <option value="all">{t('all_statuses')}</option>
              <option value="PAID">{t('paid_status')}</option>
              <option value="UNPAID">{t('unpaid_status')}</option>
            </select>
          </div>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="w-full md:w-auto flex items-center justify-center gap-2 bg-blue-600 text-white px-6 py-2.5 rounded-xl font-bold shadow-lg shadow-blue-100 hover:bg-blue-700 transition-all active:scale-95"
        >
          <Plus size={20} aria-hidden="true" />
          {t('create_invoice')}
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden relative">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50 border-b border-slate-100">
              <tr>
                {isAdmin && (
                  <th className="px-6 py-4 w-10">
                    <button onClick={handleSelectAll} className="text-slate-400 hover:text-blue-600 transition-colors" aria-label={isRTL ? 'تحديد الكل' : 'Select all'}>
                      {selectedIds.size === filteredInvoices.length && filteredInvoices.length > 0
                        ? <CheckSquare size={20} className="text-blue-600" aria-hidden="true" />
                        : <Square size={20} aria-hidden="true" />
                      }
                    </button>
                  </th>
                )}
                <th className={`px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider ${isRTL ? 'text-right' : ''}`}>ID</th>
                <th className={`px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider ${isRTL ? 'text-right' : ''}`}>{t('patient')}</th>
                <th className={`px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider ${isRTL ? 'text-right' : ''}`}>{t('doctor')}</th>
                <th className={`px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider ${isRTL ? 'text-right' : ''}`}>{t('status')}</th>
                <th className={`px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider ${isRTL ? 'text-right' : ''}`}>{t('amount')}</th>
                <th className={`px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider ${isRTL ? 'text-right' : ''}`}>{t('action')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredInvoices.slice().reverse().map((inv) => (
                <tr
                  key={inv.id}
                  className={`transition-colors cursor-pointer group ${selectedIds.has(inv.id) ? 'bg-blue-50/50' : 'hover:bg-slate-50/50'}`}
                  onClick={() => setViewInvoice(inv)}
                >
                  {isAdmin && (
                    <td className="px-6 py-4" onClick={(e) => e.stopPropagation()}>
                      <button onClick={() => toggleSelect(inv.id)} className="text-slate-400 hover:text-blue-600 transition-colors" aria-label={isRTL ? 'تحديد الفاتورة' : 'Select invoice'}>
                        {selectedIds.has(inv.id) ? <CheckSquare size={20} className="text-blue-600" aria-hidden="true" /> : <Square size={20} aria-hidden="true" />}
                      </button>
                    </td>
                  )}
                  <td className="px-6 py-4 text-sm font-semibold text-blue-600">{inv.id}</td>
                  <td className="px-6 py-4">
                    <div className="text-sm font-medium text-slate-800">{inv.patientName}</div>
                    <div className="text-[10px] text-slate-400 font-bold">{toDate(inv.createdAt).toLocaleDateString()}</div>
                    {inv.comments && (
                      <div className="text-[10px] text-blue-400 truncate max-w-[200px] mt-0.5" title={inv.comments}>
                        <MessageSquare size={9} className="inline mr-1" /> {inv.comments}
                      </div>
                    )}
                  </td>
                  <td className="px-6 py-4 text-sm text-slate-600">{inv.doctorName}</td>
                  <td className="px-6 py-4">
                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-tight ${inv.status === 'PAID' ? 'bg-emerald-100 text-emerald-600' : 'bg-amber-100 text-amber-600'}`}>
                      {inv.status === 'PAID' ? t('paid_status') : t('unpaid_status')}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="text-sm font-bold text-slate-800">{settings.currencySymbol}{inv.netAmount.toLocaleString()}</div>
                    {inv.discountTotal > 0 && (
                      <div className="text-[10px] text-red-400 font-bold mt-0.5">
                        -{settings.currencySymbol}{inv.discountTotal.toLocaleString()} {isRTL ? 'خصم' : 'disc.'}
                      </div>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <button
                        title={t('edit_invoice')}
                        aria-label={isRTL ? 'تعديل الفاتورة' : 'Edit invoice'}
                        className="p-2 text-slate-400 hover:text-blue-600 transition-colors"
                        onClick={(e) => {
                          e.stopPropagation();
                          // Normalize legacy single-image invoices so edits operate on the array.
                          setEditInvoice({ ...inv, attachments: getAttachments(inv) });
                        }}
                      >
                        <Edit2 size={16} aria-hidden="true" />
                      </button>
                      <button
                        title={t('delete_invoice')}
                        aria-label={isRTL ? 'حذف الفاتورة' : 'Delete invoice'}
                        className="p-2 text-slate-400 hover:text-red-600 transition-colors"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteInvoice(inv);
                        }}
                      >
                        <Trash2 size={16} aria-hidden="true" />
                      </button>
                      <button
                        className="p-2 text-slate-400 hover:text-blue-600 transition-colors"
                        aria-label={isRTL ? 'عرض الفاتورة' : 'View invoice'}
                        onClick={(e) => {
                          e.stopPropagation();
                          setViewInvoice(inv);
                        }}
                      >
                        <Download size={18} aria-hidden="true" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredInvoices.length === 0 && (
                <tr>
                  <td colSpan={isAdmin ? 7 : 6} className="px-6 py-12 text-center text-slate-400 italic">
                    {isRTL ? "لا يوجد فواتير مطابقة للبحث" : "No matching invoices found"}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {(showModal || editInvoice) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl p-8 overflow-y-auto max-h-[90vh] scale-in-center">
            <div className="flex justify-between items-center mb-8">
              <h3 className="text-2xl font-black text-slate-800 tracking-tight">
                {editInvoice ? t('edit_invoice') : t('create_invoice')}
              </h3>
              <button onClick={() => { setShowModal(false); setEditInvoice(null); setValidationErrors({}); }} className="text-slate-400 hover:text-slate-600 transition-colors" aria-label={isRTL ? 'إغلاق' : 'Close'}>
                <X size={28} aria-hidden="true" />
              </button>
            </div>
            <form onSubmit={editInvoice ? handleUpdateSubmit : handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label htmlFor="invoice-patient" className="block text-sm font-black text-slate-700 mb-2 uppercase tracking-wide">{t('patient')}</label>
                  <div className="relative">
                    <User className={`absolute top-1/2 -translate-y-1/2 ${isRTL ? 'right-4' : 'left-4'} text-slate-400`} size={18} aria-hidden="true" />
                    <input
                      id="invoice-patient"
                      type="text" required
                      className={`w-full ${isRTL ? 'pr-12' : 'pl-12'} pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 transition-all`}
                      value={editInvoice ? editInvoice.patientName : newInvoice.patientName}
                      onChange={(e) => editInvoice
                        ? setEditInvoice({...editInvoice, patientName: e.target.value})
                        : setNewInvoice({...newInvoice, patientName: e.target.value})}
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="invoice-doctor" className="block text-sm font-black text-slate-700 mb-2 uppercase tracking-wide">{t('doctor')}</label>
                  <div className="relative">
                    <Stethoscope className={`absolute top-1/2 -translate-y-1/2 ${isRTL ? 'right-4' : 'left-4'} text-slate-400`} size={18} aria-hidden="true" />
                    <select
                      id="invoice-doctor"
                      required
                      aria-invalid={!!validationErrors.doctor}
                      aria-describedby={validationErrors.doctor ? "doctor-error" : undefined}
                      className={`w-full ${isRTL ? 'pr-12' : 'pl-12'} pr-4 py-3 bg-slate-50 border ${validationErrors.doctor ? 'border-red-500' : 'border-slate-200'} rounded-xl outline-none focus:ring-2 focus:ring-blue-500 transition-all appearance-none`}
                      value={editInvoice ? editInvoice.doctorId : newInvoice.doctorId}
                      onChange={(e) => {
                        if (validationErrors.doctor) setValidationErrors(prev => ({...prev, doctor: undefined}));
                        editInvoice
                          ? setEditInvoice({...editInvoice, doctorId: e.target.value})
                          : setNewInvoice({...newInvoice, doctorId: e.target.value});
                      }}
                    >
                      <option value="">{t('select_doctor')}</option>
                      {doctors.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                    </select>
                  </div>
                  {validationErrors.doctor && (
                    <p id="doctor-error" className="mt-2 text-sm text-red-600 font-bold flex items-center gap-1" role="alert">
                      <AlertCircle size={14} aria-hidden="true" />
                      {validationErrors.doctor}
                    </p>
                  )}
                </div>
              </div>

              {!editInvoice && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label htmlFor="invoice-phone" className="block text-sm font-black text-slate-700 mb-2 uppercase tracking-wide">{t('patient_phone')}</label>
                    <div className="relative">
                      <Phone className={`absolute top-1/2 -translate-y-1/2 ${isRTL ? 'right-4' : 'left-4'} text-slate-400`} size={18} aria-hidden="true" />
                      <input
                        id="invoice-phone"
                        type="tel"
                        className={`w-full ${isRTL ? 'pr-12' : 'pl-12'} pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 transition-all`}
                        value={newInvoice.patientPhone || ''}
                        onChange={(e) => setNewInvoice({...newInvoice, patientPhone: e.target.value})}
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="invoice-priority" className="block text-sm font-black text-slate-700 mb-2 uppercase tracking-wide">{t('priority')}</label>
                    <select
                      id="invoice-priority"
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 transition-all appearance-none font-bold text-sm"
                      value={newPriority}
                      onChange={(e) => setNewPriority(e.target.value as PriorityLevel)}
                    >
                      <option value={PriorityLevel.NORMAL}>{t('normal')}</option>
                      <option value={PriorityLevel.URGENT}>{t('urgent')}</option>
                      <option value={PriorityLevel.EMERGENCY}>{t('emergency')}</option>
                    </select>
                  </div>
                </div>
              )}

              <div>
                <label htmlFor="invoice-date" className="block text-sm font-black text-slate-700 mb-2 uppercase tracking-wide flex items-center gap-2">
                  <Calendar size={16} className="text-blue-500" aria-hidden="true" />
                  {t('invoice_date')}
                </label>
                <input
                  id="invoice-date"
                  type="date"
                  required
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 transition-all font-bold text-sm"
                  value={new Date((editInvoice ? editInvoice.createdAt : newInvoice.createdAt) || Date.now()).toISOString().split('T')[0]}
                  onChange={(e) => {
                    const ms = new Date(e.target.value).getTime();
                    if (isNaN(ms)) return;
                    editInvoice
                      ? setEditInvoice({...editInvoice, createdAt: ms})
                      : setNewInvoice({...newInvoice, createdAt: ms});
                  }}
                />
              </div>

              <div className="space-y-4">
                 <h4 className="text-sm font-black text-slate-700 uppercase tracking-wide">{t('services')}</h4>
                 {validationErrors.services && (
                   <p id="services-error" className="text-sm text-red-600 font-bold flex items-center gap-1" role="alert">
                     <AlertCircle size={14} aria-hidden="true" />
                     {validationErrors.services}
                   </p>
                 )}
                 <div className="flex flex-wrap gap-2">
                   {services.map(s => (
                     <button
                       type="button"
                       key={s.id}
                       onClick={() => handleAddService(s.id, !!editInvoice)}
                       className="px-4 py-2 bg-blue-50 text-blue-600 rounded-xl text-xs font-black hover:bg-blue-600 hover:text-white transition-all active:scale-95 border border-blue-100"
                     >
                       + {s.name} {s.doctorId && `(${getDoctorName(s.doctorId)})`}
                     </button>
                   ))}
                 </div>
                 <div className="bg-slate-50 p-4 rounded-2xl space-y-3 border border-slate-100 min-h-[120px] shadow-inner">
                   {(editInvoice ? editInvoice.services : newInvoice.services)?.map((s, idx) => (
                     <div key={idx} className="flex flex-col lg:flex-row lg:items-center justify-between bg-white p-4 rounded-xl shadow-sm gap-4 border border-slate-50 animate-in slide-in-from-top-2">
                       <div className="flex-1 min-w-0">
                        <span className="text-sm font-bold text-slate-800 block truncate">{s.serviceName}</span>
                        {s.doctorId && (
                          <p className="text-[9px] text-blue-600 font-black uppercase tracking-widest mt-0.5">
                            {t('performed_by')}: {getDoctorName(s.doctorId)}
                          </p>
                        )}
                       </div>
                       <div className="grid grid-cols-2 lg:flex lg:items-center gap-4">
                         <div className="flex flex-col items-start">
                            <label htmlFor={`service-price-${idx}`} className="text-[10px] text-slate-400 font-bold uppercase mb-1">{t('price')}</label>
                            <div className="relative">
                              <DollarSign size={12} className={`absolute top-1/2 -translate-y-1/2 ${isRTL ? 'right-2' : 'left-2'} text-slate-400`} aria-hidden="true" />
                              <input
                                id={`service-price-${idx}`}
                                type="number"
                                className={`w-24 ${isRTL ? 'pr-6' : 'pl-6'} pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-sm font-bold focus:ring-2 focus:ring-blue-500 outline-none text-slate-800`}
                                value={s.price}
                                onChange={(e) => updateServicePrice(idx, Number(e.target.value), !!editInvoice)}
                                min="0"
                              />
                            </div>
                         </div>
                         <div className="flex flex-col items-start">
                            <label htmlFor={`service-discount-${idx}`} className="text-[10px] text-slate-400 font-bold uppercase mb-1">{isRTL ? 'خصم' : 'Disc'}</label>
                            <input
                              id={`service-discount-${idx}`}
                              type="number"
                              className="w-20 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-sm font-bold focus:ring-2 focus:ring-blue-500 outline-none text-blue-600"
                              value={s.discount}
                              onChange={(e) => updateDiscount(idx, Number(e.target.value), !!editInvoice)}
                              min="0"
                            />
                         </div>
                         <div className="flex items-center justify-end col-span-2 lg:col-span-1">
                          <button type="button" onClick={() => removeService(idx, !!editInvoice)} className="text-red-400 hover:text-red-600 transition-colors p-2 hover:bg-red-50 rounded-lg" aria-label={isRTL ? 'إزالة الخدمة' : 'Remove service'}>
                              <MinusCircle size={22} aria-hidden="true" />
                          </button>
                         </div>
                       </div>
                     </div>
                   ))}
                 </div>
              </div>

              <div>
                <label htmlFor="invoice-comments" className="block text-sm font-black text-slate-700 mb-2 uppercase tracking-wide flex items-center gap-2">
                  <MessageSquare size={16} className="text-blue-500" />
                  {t('invoice_comments')}
                </label>
                <textarea
                  id="invoice-comments"
                  rows={3}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 transition-all text-sm"
                  placeholder={t('invoice_comments_placeholder')}
                  value={editInvoice ? editInvoice.comments : newInvoice.comments}
                  onChange={(e) => editInvoice
                    ? setEditInvoice({...editInvoice, comments: e.target.value})
                    : setNewInvoice({...newInvoice, comments: e.target.value})}
                />
              </div>

              <div>
                <label className="block text-sm font-black text-slate-700 mb-2 uppercase tracking-wide flex items-center gap-2">
                  <Paperclip size={16} className="text-blue-500" aria-hidden="true" />
                  {t('attachment')}
                </label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={handleAttachmentUpload}
                  aria-label={t('add_attachments')}
                />
                {(() => {
                  const galleryAttachments = getAttachments(editInvoice ?? newInvoice);
                  return (
                    <>
                      {galleryAttachments.length > 0 && (
                        <div className="flex flex-wrap gap-3 mb-3">
                          {galleryAttachments.map((att) => (
                            <div key={att.path || att.url} className="relative group">
                              <a href={att.url} target="_blank" rel="noopener noreferrer">
                                <img
                                  src={att.url}
                                  alt={t('attachment')}
                                  className="w-20 h-20 rounded-lg object-cover border border-slate-200"
                                />
                              </a>
                              <button
                                type="button"
                                onClick={() => handleAttachmentRemove(att.path)}
                                disabled={isUploadingAttachment}
                                aria-label={t('remove_attachment')}
                                className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-0.5 shadow-md hover:bg-red-600 transition-all disabled:opacity-50"
                              >
                                <X size={14} aria-hidden="true" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                      {galleryAttachments.length < MAX_ATTACHMENTS && (
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          disabled={isUploadingAttachment}
                          className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-slate-50 border border-dashed border-slate-300 rounded-xl text-sm font-bold text-slate-500 hover:border-blue-400 hover:text-blue-600 transition-all disabled:opacity-50"
                        >
                          {isUploadingAttachment
                            ? <><Loader2 size={18} className="animate-spin" aria-hidden="true" /> {t('attachment_uploading')}</>
                            : <><Paperclip size={18} aria-hidden="true" /> {t('add_attachments')}</>}
                        </button>
                      )}
                    </>
                  );
                })()}
                {attachmentError && (
                  <p className="mt-2 text-sm text-red-600 font-bold flex items-center gap-1" role="alert">
                    <AlertCircle size={14} aria-hidden="true" />
                    {attachmentError}
                  </p>
                )}
              </div>

              <div className="p-6 bg-slate-900 rounded-3xl space-y-6 shadow-xl shadow-slate-200">
                <div className="flex items-center justify-between">
                  <div className="text-white">
                    <p className="text-xs font-bold uppercase tracking-widest opacity-80">{t('total_net')}</p>
                    <p className="text-3xl font-black">
                      {settings.currencySymbol}
                      {(editInvoice ? editInvoice.services : (newInvoice.services || [])).reduce((a,b)=>a+(b.price-b.discount),0).toLocaleString()}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => editInvoice
                        ? setEditInvoice({...editInvoice, status: 'PAID'})
                        : setNewInvoice({...newInvoice, status: 'PAID'})}
                      className={`px-4 py-2 rounded-xl text-xs font-black transition-all border ${ (editInvoice ? editInvoice.status : newInvoice.status) === 'PAID' ? 'bg-emerald-500 text-white border-emerald-500' : 'bg-transparent text-slate-400 border-slate-700 hover:text-white'}`}
                    >
                      {t('paid_status')}
                    </button>
                    <button
                      type="button"
                      onClick={() => editInvoice
                        ? setEditInvoice({...editInvoice, status: 'UNPAID'})
                        : setNewInvoice({...newInvoice, status: 'UNPAID'})}
                      className={`px-4 py-2 rounded-xl text-xs font-black transition-all border ${ (editInvoice ? editInvoice.status : newInvoice.status) === 'UNPAID' ? 'bg-amber-500 text-white border-amber-500' : 'bg-transparent text-slate-400 border-slate-700 hover:text-white'}`}
                    >
                      {t('unpaid_status')}
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row justify-end gap-3 pt-6 border-t border-slate-100">
                <button type="button" onClick={() => { setShowModal(false); setEditInvoice(null); setValidationErrors({}); }} className="px-8 py-4 text-slate-500 font-black hover:bg-slate-50 rounded-2xl transition-all">{t('cancel')}</button>
                <button type="submit" className="px-12 py-4 bg-blue-600 text-white font-black rounded-2xl shadow-xl hover:bg-blue-700 transition-all active:scale-95">{t('confirm')}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {viewInvoice && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300 print:bg-white print:static print:p-0">
          <div className="bg-white w-full max-w-xl rounded-[2.5rem] shadow-2xl p-0 overflow-hidden scale-in-center print:shadow-none print:rounded-none print:max-w-full">
            <div className="bg-slate-900 p-8 text-white flex justify-between items-start print:bg-white print:text-slate-900 print:p-6 print:border-b print:border-slate-200">
              <div>
                <div className="flex items-center gap-3 mb-4">
                  {settings.logoUrl ? (
                    <img src={settings.logoUrl} alt="" className="w-10 h-10 rounded-xl object-contain" />
                  ) : (
                    <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-500/20 print:shadow-none">
                      <Stethoscope className="text-white w-6 h-6 print:text-blue-600" />
                    </div>
                  )}
                  <span className="text-xl font-black tracking-tight">{settings.clinicName || 'Medisys Clinic'}</span>
                </div>
                {/* Print-only clinic contact info */}
                <div className="hidden print:block text-sm text-slate-500 mb-4 space-y-0.5">
                  {settings.clinicAddress && <p>{settings.clinicAddress}</p>}
                  {settings.clinicPhone && <p>{settings.clinicPhone}</p>}
                  {settings.clinicEmail && <p>{settings.clinicEmail}</p>}
                </div>
                <h3 className="text-3xl font-black mb-1 print:text-xl">{isRTL ? 'تفاصيل الفاتورة' : 'Invoice Details'}</h3>
                <div className="flex items-center gap-3">
                  <p className="text-slate-400 text-sm font-bold uppercase tracking-widest flex items-center gap-2 print:text-slate-500">
                    <Hash size={14} aria-hidden="true" /> {viewInvoice.id}
                  </p>
                  <span className={`px-2 py-0.5 rounded-lg text-[10px] font-black uppercase tracking-tight ${viewInvoice.status === 'PAID' ? 'bg-emerald-500/20 text-emerald-400 print:bg-emerald-100 print:text-emerald-700' : 'bg-amber-500/20 text-amber-400 print:bg-amber-100 print:text-amber-700'}`}>
                    {viewInvoice.status === 'PAID' ? t('paid_status') : t('unpaid_status')}
                  </span>
                </div>
              </div>
              <button onClick={() => setViewInvoice(null)} className="text-slate-400 hover:text-white transition-colors p-2 bg-white/5 rounded-xl print:hidden" aria-label={isRTL ? 'إغلاق' : 'Close'}>
                <X size={24} aria-hidden="true" />
              </button>
            </div>

            <div className="p-8 space-y-8 print:p-6">
              <div className="grid grid-cols-2 gap-8">
                <div className="space-y-1">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                    <User size={12} className="text-blue-500" aria-hidden="true" /> {t('patient')}
                  </p>
                  <p className="text-lg font-black text-slate-800">{viewInvoice.patientName}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                    <Stethoscope size={12} className="text-blue-500" /> {t('doctor')}
                  </p>
                  <p className="text-lg font-black text-slate-800">{viewInvoice.doctorName}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                    <Calendar size={12} className="text-blue-500" /> {t('date')}
                  </p>
                  <p className="text-lg font-black text-slate-800">{toDate(viewInvoice.createdAt).toLocaleDateString()}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                    <CreditCard size={12} className="text-blue-500" /> {isRTL ? 'طريقة الدفع' : 'Payment'}
                  </p>
                  <p className="text-lg font-black text-slate-800">{viewInvoice.paymentMethod}</p>
                </div>
              </div>

              <div className="space-y-3">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{t('services')}</p>
                <div className="space-y-2">
                  {viewInvoice.services.map((item, i) => (
                    <div key={i} className="flex justify-between items-center p-4 bg-slate-50 rounded-2xl border border-slate-100">
                      <div>
                        <p className="text-sm font-bold text-slate-800">{item.serviceName}</p>
                        {item.doctorId && (
                          <p className="text-[10px] text-blue-600 font-black uppercase mt-0.5">
                            {t('performed_by')}: {getDoctorName(item.doctorId)}
                          </p>
                        )}
                      </div>
                      <div className="text-right">
                        <p className="text-md font-black text-slate-800">
                          {settings.currencySymbol}{(item.price - item.discount).toLocaleString()}
                        </p>
                        {item.discount > 0 && (
                          <p className="text-[10px] text-red-400 font-bold mt-0.5">
                            <span className="line-through text-slate-400">{settings.currencySymbol}{item.price.toLocaleString()}</span>
                            {' '}-{settings.currencySymbol}{item.discount.toLocaleString()}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {viewInvoice.comments && (
                <div className="space-y-3">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                    <MessageSquare size={12} className="text-blue-500" /> {t('invoice_comments')}
                  </p>
                  <div className="p-4 bg-blue-50 rounded-2xl border border-blue-100">
                    <p className="text-sm text-slate-700 whitespace-pre-wrap">{viewInvoice.comments}</p>
                  </div>
                </div>
              )}

              {getAttachments(viewInvoice).length > 0 && (
                <div className="space-y-3">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                    <Paperclip size={12} className="text-blue-500" /> {t('attachment')}
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {getAttachments(viewInvoice).map((att) => (
                      <a key={att.path || att.url} href={att.url} target="_blank" rel="noopener noreferrer" className="block">
                        <img
                          src={att.url}
                          alt={t('attachment')}
                          className="w-full h-32 object-cover rounded-2xl border border-slate-200 bg-slate-50"
                        />
                      </a>
                    ))}
                  </div>
                </div>
              )}

              <div className="pt-6 border-t border-slate-100 space-y-3">
                 <div className="flex justify-between items-center pt-3 border-t-2 border-slate-900">
                   <span className="text-lg font-black text-slate-900 uppercase tracking-wider">{isRTL ? 'الصافي النهائي' : 'Final Net'}</span>
                   <span className="text-3xl font-black text-blue-600">
                    {settings.currencySymbol}{viewInvoice.netAmount.toLocaleString()}
                   </span>
                 </div>
              </div>

              <div className="flex gap-4 pt-4 print:hidden">
                <button onClick={() => setViewInvoice(null)} className="flex-1 py-4 bg-slate-100 text-slate-600 font-black rounded-2xl hover:bg-slate-200 transition-all active:scale-95">
                  {isRTL ? 'إغلاق' : 'Close'}
                </button>
                <button onClick={() => window.print()} className="flex-1 py-4 bg-blue-600 text-white font-black rounded-2xl shadow-xl shadow-blue-100 hover:bg-blue-700 transition-all active:scale-95 flex items-center justify-center gap-2">
                  <Download size={20} aria-hidden="true" />
                  {isRTL ? 'طباعة' : 'Print Invoice'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Invoices;
