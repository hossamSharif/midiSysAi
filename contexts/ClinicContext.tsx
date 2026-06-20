/**
 * ClinicContext Provider
 * T012: Create ClinicContext provider with clinic data state
 * FR-003: Firestore as primary database for all clinic data
 * FR-004: Multi-tenant data isolation using clinicId
 * FR-011: Offline mode with real-time listeners for all collections
 */

import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { useAuth } from './AuthContext';
import { useConnectivity } from './ConnectivityContext';
import {
  Doctor,
  Service,
  Invoice,
  Expense,
  DoctorPayment,
  QueueItem,
  QueueStatus,
  ClinicSettings,
  User,
} from '../types';
import {
  useRealtimeCollection,
  useMutation,
  useClinicData,
  orderBy,
  type AppError,
  type CommissionEntry,
  createInvoiceWithBalanceUpdate,
  updateInvoiceWithBalanceUpdate,
  deleteInvoiceWithBalanceUpdate,
  createDoctorPaymentWithBalanceUpdate,
  updateDoctorPaymentWithBalanceUpdate,
  deleteDoctorPaymentWithBalanceUpdate,
  createExpenseWithBalanceUpdate,
  updateExpenseApprovalWithBalanceUpdate,
  updateExpenseWithBalanceUpdate,
  deleteExpenseWithBalanceUpdate,
  recalculateBalances,
  recalculateDoctorBalances,
  updateQueueItemStatus as updateQueueItemStatusFn,
  batchUpdateQueueOrder as batchUpdateQueueOrderFn,
} from '../services/firebase';

interface ClinicContextType {
  // Data
  doctors: Doctor[];
  services: Service[];
  invoices: Invoice[];
  expenses: Expense[];
  doctorPayments: DoctorPayment[];
  queue: QueueItem[];
  users: User[];
  settings: ClinicSettings;
  balanceCash: number;
  balanceBank: number;
  expenseCategories: string[];

  // Loading states
  loading: boolean;           // Only blocks on essential clinic settings data
  doctorsLoading: boolean;
  servicesLoading: boolean;
  invoicesLoading: boolean;
  expensesLoading: boolean;
  paymentsLoading: boolean;
  queueLoading: boolean;
  error: AppError | null;

  // Sync state
  hasPendingWrites: boolean;

  // Mutations
  addDoctor: (doctor: Omit<Doctor, 'id'>) => Promise<boolean>;
  updateDoctor: (id: string, doctor: Partial<Doctor>) => Promise<boolean>;
  deleteDoctor: (id: string) => Promise<boolean>;

  addService: (service: Omit<Service, 'id'>) => Promise<boolean>;
  updateService: (id: string, service: Partial<Service>) => Promise<boolean>;
  deleteService: (id: string) => Promise<boolean>;

  addInvoice: (invoice: Omit<Invoice, 'id'>) => Promise<boolean>;
  updateInvoice: (id: string, invoice: Partial<Invoice>) => Promise<boolean>;
  deleteInvoice: (id: string) => Promise<boolean>;

  addExpense: (expense: Omit<Expense, 'id'>) => Promise<boolean>;
  updateExpense: (id: string, expense: Partial<Expense>) => Promise<boolean>;
  deleteExpense: (id: string) => Promise<boolean>;

  addDoctorPayment: (payment: Omit<DoctorPayment, 'id'>) => Promise<boolean>;
  updateDoctorPayment: (id: string, payment: Partial<DoctorPayment>) => Promise<boolean>;
  deleteDoctorPayment: (id: string) => Promise<boolean>;

  addQueueItem: (item: Omit<QueueItem, 'id'>) => Promise<boolean>;
  updateQueueItem: (id: string, item: Partial<QueueItem>) => Promise<boolean>;
  deleteQueueItem: (id: string) => Promise<boolean>;
  setQueueStatus: (id: string, status: QueueStatus) => Promise<boolean>;
  reorderQueueItems: (orderUpdates: Array<{ id: string; order: number }>) => Promise<boolean>;

  addUser: (user: Omit<User, 'id'>) => Promise<boolean>;
  updateUser: (id: string, user: Partial<User>) => Promise<boolean>;

  // Atomic composite operations (batch writes)
  addInvoiceAtomic: (invoice: Omit<Invoice, 'id'>, commissions: CommissionEntry[], queueItem?: Omit<QueueItem, 'id'>) => Promise<boolean>;
  updateInvoiceAtomic: (invoiceId: string, updatedInvoice: Partial<Invoice>, oldCommissions: CommissionEntry[], newCommissions: CommissionEntry[], oldInvoice: Invoice) => Promise<boolean>;
  deleteInvoiceAtomic: (invoice: Invoice, commissions: CommissionEntry[]) => Promise<boolean>;
  addDoctorPaymentAtomic: (payment: Omit<DoctorPayment, 'id'>, doctor: Doctor) => Promise<boolean>;
  updateDoctorPaymentAtomic: (oldPayment: DoctorPayment, newPayment: DoctorPayment, doctor: Doctor) => Promise<boolean>;
  deleteDoctorPaymentAtomic: (payment: DoctorPayment, doctor: Doctor) => Promise<boolean>;
  addExpenseAtomic: (expense: Omit<Expense, 'id'>) => Promise<boolean>;
  approveExpenseAtomic: (expense: Expense) => Promise<boolean>;
  updateExpenseAtomic: (oldExpense: Expense, updates: Partial<Expense>) => Promise<boolean>;
  deleteExpenseAtomic: (expense: Expense) => Promise<boolean>;

  addExpenseCategory: (category: string) => Promise<boolean>;
  deleteExpenseCategory: (category: string) => Promise<boolean>;

  updateSettings: (settings: Partial<ClinicSettings>) => Promise<boolean>;
  updateBalances: (cash: number, bank: number) => Promise<boolean>;

  // Reconciliation
  reconcileBalances: () => Promise<{ balanceCash: number; balanceBank: number } | null>;
  reconcileDoctorBalances: () => Promise<boolean>;

  // Refresh data (no-op with real-time listeners, kept for backward compatibility)
  refresh: () => void;
}

const defaultSettings: ClinicSettings = {
  language: 'ar',
  currency: 'USD',
  currencySymbol: '$',
};

const ClinicContext = createContext<ClinicContextType | undefined>(undefined);

interface ClinicProviderProps {
  children: ReactNode;
}

export const ClinicProvider: React.FC<ClinicProviderProps> = ({ children }) => {
  const { user } = useAuth();
  const clinicId = user?.clinicId;
  const { reportPendingWrites } = useConnectivity();

  // T034: Use useClinicData hook for clinic document (settings, balances, categories)
  const {
    settings: clinicSettings,
    balanceCash: clinicBalanceCash,
    balanceBank: clinicBalanceBank,
    expenseCategories: clinicExpenseCategories,
    loading: clinicDataLoading,
    error: clinicDataError,
    updateSettings: updateClinicSettings,
    updateBalances: updateClinicBalances,
  } = useClinicData(clinicId);

  // Derive settings with fallback to defaults
  const settings: ClinicSettings = clinicSettings ?? defaultSettings;
  const balanceCash = clinicBalanceCash;
  const balanceBank = clinicBalanceBank;
  const expenseCategories = clinicExpenseCategories.length > 0
    ? clinicExpenseCategories
    : ['utilities', 'rent', 'salaries', 'supplies', 'marketing', 'maintenance', 'miscellaneous'];

  // FR-011: Use real-time listeners for all collections (enables offline reads from cache + auto-sync)
  const { data: doctors, loading: doctorsLoading, error: doctorsError, hasPendingWrites: doctorsPending } =
    useRealtimeCollection<Doctor>(clinicId, 'doctors');

  const { data: services, loading: servicesLoading, error: servicesError, hasPendingWrites: servicesPending } =
    useRealtimeCollection<Service>(clinicId, 'services');

  const { data: invoices, loading: invoicesLoading, error: invoicesError, hasPendingWrites: invoicesPending } =
    useRealtimeCollection<Invoice>(clinicId, 'invoices', [orderBy('createdAt', 'desc')]);

  const { data: expenses, loading: expensesLoading, error: expensesError, hasPendingWrites: expensesPending } =
    useRealtimeCollection<Expense>(clinicId, 'expenses', [orderBy('date', 'desc')]);

  const { data: doctorPayments, loading: paymentsLoading, error: paymentsError, hasPendingWrites: paymentsPending } =
    useRealtimeCollection<DoctorPayment>(clinicId, 'doctorPayments', [orderBy('date', 'desc')]);

  // FR-006: Real-time queue updates
  const { data: queue, loading: queueLoading, error: queueError, hasPendingWrites: queuePending } =
    useRealtimeCollection<QueueItem>(clinicId, 'queue', [orderBy('checkInTime', 'asc')]);

  // T042: Users collection (now real-time for offline support)
  const { data: users, loading: usersLoading, error: usersError, hasPendingWrites: usersPending } =
    useRealtimeCollection<User>(clinicId, 'users');

  // Mutation hooks
  const doctorMutation = useMutation<Doctor>(clinicId, 'doctors');
  const serviceMutation = useMutation<Service>(clinicId, 'services');
  const invoiceMutation = useMutation<Invoice>(clinicId, 'invoices');
  const expenseMutation = useMutation<Expense>(clinicId, 'expenses');
  const paymentMutation = useMutation<DoctorPayment>(clinicId, 'doctorPayments');
  const queueMutation = useMutation<QueueItem>(clinicId, 'queue');
  const userMutation = useMutation<User>(clinicId, 'users');

  // Only block UI on essential clinic settings data (balances, currency, language)
  // Individual collection loading states are exposed for components to show their own loaders
  const loading = clinicDataLoading;

  const error = clinicDataError || doctorsError || servicesError || invoicesError ||
                expensesError || paymentsError || queueError || usersError;

  // Aggregate pending writes across all collections
  const hasPendingWrites = doctorsPending || servicesPending || invoicesPending ||
                           expensesPending || paymentsPending || queuePending || usersPending;

  // Report sync state to ConnectivityContext
  useEffect(() => {
    reportPendingWrites(hasPendingWrites);
  }, [hasPendingWrites, reportPendingWrites]);

  // No-op refresh (real-time listeners auto-update; kept for backward compatibility)
  const refresh = useCallback(() => {
    // With real-time listeners, data updates automatically from Firestore cache/server
  }, []);

  // CRUD operations (no refetch needed — real-time listeners auto-update)
  const addDoctor = async (doctor: Omit<Doctor, 'id'>): Promise<boolean> => {
    const result = await doctorMutation.create(doctor);
    return result.success;
  };

  const updateDoctor = async (id: string, doctor: Partial<Doctor>): Promise<boolean> => {
    const result = await doctorMutation.update(id, doctor);
    return result.success;
  };

  const deleteDoctor = async (id: string): Promise<boolean> => {
    const result = await doctorMutation.remove(id);
    return result.success;
  };

  const addService = async (service: Omit<Service, 'id'>): Promise<boolean> => {
    const result = await serviceMutation.create(service);
    return result.success;
  };

  const updateService = async (id: string, service: Partial<Service>): Promise<boolean> => {
    const result = await serviceMutation.update(id, service);
    return result.success;
  };

  const deleteService = async (id: string): Promise<boolean> => {
    const result = await serviceMutation.remove(id);
    return result.success;
  };

  const addInvoice = async (invoice: Omit<Invoice, 'id'>): Promise<boolean> => {
    const result = await invoiceMutation.create(invoice);
    return result.success;
  };

  const updateInvoice = async (id: string, invoice: Partial<Invoice>): Promise<boolean> => {
    const result = await invoiceMutation.update(id, invoice);
    return result.success;
  };

  const deleteInvoice = async (id: string): Promise<boolean> => {
    const result = await invoiceMutation.remove(id);
    return result.success;
  };

  const addExpense = async (expense: Omit<Expense, 'id'>): Promise<boolean> => {
    const result = await expenseMutation.create(expense);
    return result.success;
  };

  const updateExpense = async (id: string, expense: Partial<Expense>): Promise<boolean> => {
    const result = await expenseMutation.update(id, expense);
    return result.success;
  };

  const deleteExpense = async (id: string): Promise<boolean> => {
    const result = await expenseMutation.remove(id);
    return result.success;
  };

  const addDoctorPayment = async (payment: Omit<DoctorPayment, 'id'>): Promise<boolean> => {
    const result = await paymentMutation.create(payment);
    return result.success;
  };

  const updateDoctorPayment = async (id: string, payment: Partial<DoctorPayment>): Promise<boolean> => {
    const result = await paymentMutation.update(id, payment);
    return result.success;
  };

  const deleteDoctorPayment = async (id: string): Promise<boolean> => {
    const result = await paymentMutation.remove(id);
    return result.success;
  };

  // Queue operations (real-time, no refetch needed)
  const addQueueItem = async (item: Omit<QueueItem, 'id'>): Promise<boolean> => {
    const result = await queueMutation.create(item);
    return result.success;
  };

  const updateQueueItem = async (id: string, item: Partial<QueueItem>): Promise<boolean> => {
    const result = await queueMutation.update(id, item);
    return result.success;
  };

  const deleteQueueItem = async (id: string): Promise<boolean> => {
    const result = await queueMutation.remove(id);
    return result.success;
  };

  // Change a queue entry's status using the dedicated service so startTime/endTime
  // timestamps are set correctly (the generic update does not handle them).
  const setQueueStatus = async (id: string, status: QueueStatus): Promise<boolean> => {
    if (!clinicId) return false;
    const result = await updateQueueItemStatusFn(clinicId, id, status, settings.language);
    return result.success;
  };

  // Persist a reordering of waiting-list entries via a single atomic batch write.
  const reorderQueueItems = async (orderUpdates: Array<{ id: string; order: number }>): Promise<boolean> => {
    if (!clinicId || orderUpdates.length === 0) return false;
    const result = await batchUpdateQueueOrderFn(clinicId, orderUpdates, settings.language);
    return result.success;
  };

  // T042: User CRUD operations
  const addUser = async (user: Omit<User, 'id'>): Promise<boolean> => {
    const result = await userMutation.create(user);
    return result.success;
  };

  const updateUser = async (id: string, user: Partial<User>): Promise<boolean> => {
    const result = await userMutation.update(id, user);
    return result.success;
  };

  // T039: Expense category operations (stored in clinic document)
  const addExpenseCategory = async (category: string): Promise<boolean> => {
    if (expenseCategories.includes(category)) return false;
    const newCategories = [...expenseCategories, category];
    return await updateClinicSettings({ expenseCategories: newCategories } as Partial<ClinicSettings>);
  };

  const deleteExpenseCategory = async (category: string): Promise<boolean> => {
    const newCategories = expenseCategories.filter(c => c !== category);
    return await updateClinicSettings({ expenseCategories: newCategories } as Partial<ClinicSettings>);
  };

  // T034: Settings and balances persisted to Firestore clinic document
  const updateSettings = async (newSettings: Partial<ClinicSettings>): Promise<boolean> => {
    return await updateClinicSettings(newSettings);
  };

  const updateBalances = async (cash: number, bank: number): Promise<boolean> => {
    return await updateClinicBalances(cash, bank);
  };

  // ==========================================================================
  // Atomic composite operations (batch writes for data consistency)
  // ==========================================================================

  const addInvoiceAtomic = async (invoice: Omit<Invoice, 'id'>, commissions: CommissionEntry[], queueItem?: Omit<QueueItem, 'id'>): Promise<boolean> => {
    if (!clinicId) return false;
    const result = await createInvoiceWithBalanceUpdate(clinicId, invoice, commissions, queueItem);
    return result.success;
  };

  const updateInvoiceAtomic = async (
    invoiceId: string,
    updatedInvoice: Partial<Invoice>,
    oldCommissions: CommissionEntry[],
    newCommissions: CommissionEntry[],
    oldInvoice: Invoice
  ): Promise<boolean> => {
    if (!clinicId) return false;
    const result = await updateInvoiceWithBalanceUpdate(clinicId, invoiceId, updatedInvoice, oldCommissions, newCommissions, oldInvoice);
    return result.success;
  };

  const deleteInvoiceAtomic = async (invoice: Invoice, commissions: CommissionEntry[]): Promise<boolean> => {
    if (!clinicId) return false;
    const result = await deleteInvoiceWithBalanceUpdate(clinicId, invoice, commissions);
    return result.success;
  };

  const addDoctorPaymentAtomic = async (payment: Omit<DoctorPayment, 'id'>, doctor: Doctor): Promise<boolean> => {
    if (!clinicId) return false;
    const result = await createDoctorPaymentWithBalanceUpdate(clinicId, payment, doctor.id);
    return result.success;
  };

  const updateDoctorPaymentAtomic = async (oldPayment: DoctorPayment, newPayment: DoctorPayment, doctor: Doctor): Promise<boolean> => {
    if (!clinicId) return false;
    const result = await updateDoctorPaymentWithBalanceUpdate(clinicId, oldPayment, newPayment, doctor.id);
    return result.success;
  };

  const deleteDoctorPaymentAtomic = async (payment: DoctorPayment, doctor: Doctor): Promise<boolean> => {
    if (!clinicId) return false;
    const result = await deleteDoctorPaymentWithBalanceUpdate(clinicId, payment, doctor.id);
    return result.success;
  };

  const addExpenseAtomic = async (expense: Omit<Expense, 'id'>): Promise<boolean> => {
    if (!clinicId) return false;
    const result = await createExpenseWithBalanceUpdate(clinicId, expense);
    return result.success;
  };

  const approveExpenseAtomic = async (expense: Expense): Promise<boolean> => {
    if (!clinicId) return false;
    const result = await updateExpenseApprovalWithBalanceUpdate(clinicId, expense, true);
    return result.success;
  };

  const updateExpenseAtomic = async (oldExpense: Expense, updates: Partial<Expense>): Promise<boolean> => {
    if (!clinicId) return false;
    const result = await updateExpenseWithBalanceUpdate(clinicId, oldExpense, updates);
    return result.success;
  };

  const deleteExpenseAtomic = async (expense: Expense): Promise<boolean> => {
    if (!clinicId) return false;
    const result = await deleteExpenseWithBalanceUpdate(clinicId, expense);
    return result.success;
  };

  // Reconciliation: recompute balances from source transactions
  const reconcileBalances = async (): Promise<{ balanceCash: number; balanceBank: number } | null> => {
    if (!clinicId) return null;
    const result = await recalculateBalances(clinicId);
    return result.success ? result.data! : null;
  };

  const reconcileDoctorBalances = async (): Promise<boolean> => {
    if (!clinicId) return false;
    const result = await recalculateDoctorBalances(clinicId);
    return result.success;
  };

  const value: ClinicContextType = {
    // Data
    doctors,
    services,
    invoices,
    expenses,
    doctorPayments,
    queue,
    users,
    settings,
    balanceCash,
    balanceBank,
    expenseCategories,

    // State
    loading,
    doctorsLoading,
    servicesLoading,
    invoicesLoading,
    expensesLoading,
    paymentsLoading,
    queueLoading,
    error,
    hasPendingWrites,

    // Mutations
    addDoctor,
    updateDoctor,
    deleteDoctor,
    addService,
    updateService,
    deleteService,
    addInvoice,
    updateInvoice,
    deleteInvoice,
    addExpense,
    updateExpense,
    deleteExpense,
    addDoctorPayment,
    updateDoctorPayment,
    deleteDoctorPayment,
    addQueueItem,
    updateQueueItem,
    deleteQueueItem,
    setQueueStatus,
    reorderQueueItems,
    addUser,
    updateUser,
    // Atomic composite operations
    addInvoiceAtomic,
    updateInvoiceAtomic,
    deleteInvoiceAtomic,
    addDoctorPaymentAtomic,
    updateDoctorPaymentAtomic,
    deleteDoctorPaymentAtomic,
    addExpenseAtomic,
    approveExpenseAtomic,
    updateExpenseAtomic,
    deleteExpenseAtomic,

    addExpenseCategory,
    deleteExpenseCategory,
    updateSettings,
    updateBalances,

    // Reconciliation
    reconcileBalances,
    reconcileDoctorBalances,

    // Actions
    refresh,
  };

  return (
    <ClinicContext.Provider value={value}>
      {children}
    </ClinicContext.Provider>
  );
};

export const useClinic = (): ClinicContextType => {
  const context = useContext(ClinicContext);
  if (context === undefined) {
    throw new Error('useClinic must be used within a ClinicProvider');
  }
  return context;
};

export default ClinicContext;
