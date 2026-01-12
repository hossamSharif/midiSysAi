/**
 * ClinicContext Provider
 * T012: Create ClinicContext provider with clinic data state
 * FR-003: Firestore as primary database for all clinic data
 * FR-004: Multi-tenant data isolation using clinicId
 */

import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { useAuth } from './AuthContext';
import {
  Doctor,
  Service,
  Invoice,
  Expense,
  DoctorPayment,
  QueueItem,
  ClinicSettings,
} from '../types';
import {
  useCollection,
  useRealtimeCollection,
  useMutation,
} from '../services/firebase/hooks';
import { orderBy } from '../services/firebase/firestore';
import { AppError } from '../services/firebase/errors';

interface ClinicContextType {
  // Data
  doctors: Doctor[];
  services: Service[];
  invoices: Invoice[];
  expenses: Expense[];
  doctorPayments: DoctorPayment[];
  queue: QueueItem[];
  settings: ClinicSettings;
  balanceCash: number;
  balanceBank: number;
  expenseCategories: string[];

  // Loading states
  loading: boolean;
  error: AppError | null;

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

  updateSettings: (settings: Partial<ClinicSettings>) => Promise<boolean>;
  updateBalances: (cash: number, bank: number) => Promise<boolean>;

  // Refresh data
  refresh: () => void;
}

const defaultSettings: ClinicSettings = {
  language: 'en',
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

  // Local state for settings and balances (clinic document)
  const [settings, setSettings] = useState<ClinicSettings>(defaultSettings);
  const [balanceCash, setBalanceCash] = useState(0);
  const [balanceBank, setBalanceBank] = useState(0);
  const [expenseCategories, setExpenseCategories] = useState<string[]>([
    'utilities', 'rent', 'salaries', 'supplies', 'marketing', 'maintenance', 'miscellaneous'
  ]);

  // Use hooks to fetch data
  const { data: doctors, loading: doctorsLoading, error: doctorsError, refetch: refetchDoctors } =
    useCollection<Doctor>(clinicId, 'doctors');

  const { data: services, loading: servicesLoading, error: servicesError, refetch: refetchServices } =
    useCollection<Service>(clinicId, 'services');

  const { data: invoices, loading: invoicesLoading, error: invoicesError, refetch: refetchInvoices } =
    useCollection<Invoice>(clinicId, 'invoices', [orderBy('createdAt', 'desc')]);

  const { data: expenses, loading: expensesLoading, error: expensesError, refetch: refetchExpenses } =
    useCollection<Expense>(clinicId, 'expenses', [orderBy('date', 'desc')]);

  const { data: doctorPayments, loading: paymentsLoading, error: paymentsError, refetch: refetchPayments } =
    useCollection<DoctorPayment>(clinicId, 'doctorPayments', [orderBy('date', 'desc')]);

  // FR-006: Real-time queue updates
  const { data: queue, loading: queueLoading, error: queueError } =
    useRealtimeCollection<QueueItem>(clinicId, 'queue', [orderBy('checkInTime', 'asc')]);

  // Mutation hooks
  const doctorMutation = useMutation<Doctor>(clinicId, 'doctors');
  const serviceMutation = useMutation<Service>(clinicId, 'services');
  const invoiceMutation = useMutation<Invoice>(clinicId, 'invoices');
  const expenseMutation = useMutation<Expense>(clinicId, 'expenses');
  const paymentMutation = useMutation<DoctorPayment>(clinicId, 'doctorPayments');
  const queueMutation = useMutation<QueueItem>(clinicId, 'queue');

  // Combined loading and error state
  const loading = doctorsLoading || servicesLoading || invoicesLoading ||
                  expensesLoading || paymentsLoading || queueLoading;

  const error = doctorsError || servicesError || invoicesError ||
                expensesError || paymentsError || queueError;

  // Refresh all data
  const refresh = useCallback(() => {
    refetchDoctors();
    refetchServices();
    refetchInvoices();
    refetchExpenses();
    refetchPayments();
  }, [refetchDoctors, refetchServices, refetchInvoices, refetchExpenses, refetchPayments]);

  // CRUD operations with refetch
  const addDoctor = async (doctor: Omit<Doctor, 'id'>): Promise<boolean> => {
    const result = await doctorMutation.create(doctor);
    if (result.success) refetchDoctors();
    return result.success;
  };

  const updateDoctor = async (id: string, doctor: Partial<Doctor>): Promise<boolean> => {
    const result = await doctorMutation.update(id, doctor);
    if (result.success) refetchDoctors();
    return result.success;
  };

  const deleteDoctor = async (id: string): Promise<boolean> => {
    const result = await doctorMutation.remove(id);
    if (result.success) refetchDoctors();
    return result.success;
  };

  const addService = async (service: Omit<Service, 'id'>): Promise<boolean> => {
    const result = await serviceMutation.create(service);
    if (result.success) refetchServices();
    return result.success;
  };

  const updateService = async (id: string, service: Partial<Service>): Promise<boolean> => {
    const result = await serviceMutation.update(id, service);
    if (result.success) refetchServices();
    return result.success;
  };

  const deleteService = async (id: string): Promise<boolean> => {
    const result = await serviceMutation.remove(id);
    if (result.success) refetchServices();
    return result.success;
  };

  const addInvoice = async (invoice: Omit<Invoice, 'id'>): Promise<boolean> => {
    const result = await invoiceMutation.create(invoice);
    if (result.success) refetchInvoices();
    return result.success;
  };

  const updateInvoice = async (id: string, invoice: Partial<Invoice>): Promise<boolean> => {
    const result = await invoiceMutation.update(id, invoice);
    if (result.success) refetchInvoices();
    return result.success;
  };

  const deleteInvoice = async (id: string): Promise<boolean> => {
    const result = await invoiceMutation.remove(id);
    if (result.success) refetchInvoices();
    return result.success;
  };

  const addExpense = async (expense: Omit<Expense, 'id'>): Promise<boolean> => {
    const result = await expenseMutation.create(expense);
    if (result.success) refetchExpenses();
    return result.success;
  };

  const updateExpense = async (id: string, expense: Partial<Expense>): Promise<boolean> => {
    const result = await expenseMutation.update(id, expense);
    if (result.success) refetchExpenses();
    return result.success;
  };

  const deleteExpense = async (id: string): Promise<boolean> => {
    const result = await expenseMutation.remove(id);
    if (result.success) refetchExpenses();
    return result.success;
  };

  const addDoctorPayment = async (payment: Omit<DoctorPayment, 'id'>): Promise<boolean> => {
    const result = await paymentMutation.create(payment);
    if (result.success) refetchPayments();
    return result.success;
  };

  const updateDoctorPayment = async (id: string, payment: Partial<DoctorPayment>): Promise<boolean> => {
    const result = await paymentMutation.update(id, payment);
    if (result.success) refetchPayments();
    return result.success;
  };

  const deleteDoctorPayment = async (id: string): Promise<boolean> => {
    const result = await paymentMutation.remove(id);
    if (result.success) refetchPayments();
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

  // Settings and balances (would be from clinic document)
  const updateSettings = async (newSettings: Partial<ClinicSettings>): Promise<boolean> => {
    setSettings(prev => ({ ...prev, ...newSettings }));
    // TODO: Persist to Firestore clinic document
    return true;
  };

  const updateBalances = async (cash: number, bank: number): Promise<boolean> => {
    setBalanceCash(cash);
    setBalanceBank(bank);
    // TODO: Persist to Firestore clinic document
    return true;
  };

  const value: ClinicContextType = {
    // Data
    doctors,
    services,
    invoices,
    expenses,
    doctorPayments,
    queue,
    settings,
    balanceCash,
    balanceBank,
    expenseCategories,

    // State
    loading,
    error,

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
    updateSettings,
    updateBalances,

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
