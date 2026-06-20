
export enum UserRole {
  ADMIN = 'ADMIN',
  RECEPTIONIST = 'RECEPTIONIST'
}

export enum QueueStatus {
  WAITING = 'WAITING',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED'
}

export enum PriorityLevel {
  NORMAL = 'NORMAL',
  URGENT = 'URGENT',
  EMERGENCY = 'EMERGENCY'
}

export interface QueueItem {
  id: string;
  patientName: string;
  patientPhone: string;
  doctorId: string;
  doctorName: string;
  status: QueueStatus;
  priority: PriorityLevel;
  checkInTime: number;
  startTime?: number;
  endTime?: number;
}

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  active: boolean;
  password?: string;
  permissions?: {
    dashboard?: boolean;
    dailyAccounts?: boolean;
    doctors?: boolean;
    expenses?: boolean;
    services?: boolean;
    users?: boolean;
    settings?: boolean;
  };
}

export interface Service {
  id: string;
  name: string;
  description: string;
  price: number;
  doctorId?: string; 
}

export interface Doctor {
  id: string;
  name: string;
  specialization: string;
  commissionRate: number; 
  totalEarned: number;
  totalPaid: number;
}

export interface Invoice {
  id: string;
  patientName: string;
  patientPhone: string;
  doctorId: string; 
  doctorName: string;
  services: {
    serviceId: string;
    serviceName: string;
    price: number;
    discount: number;
    doctorId?: string; 
  }[];
  totalAmount: number;
  discountTotal: number;
  netAmount: number;
  paymentMethod: 'CASH' | 'BANK';
  status: 'PAID' | 'UNPAID';
  comments: string;
  createdAt: number;
  receptionistId: string;
  queueItemId?: string; // id of the waiting-list entry created alongside this invoice (links invoice ↔ queue)
  attachments?: InvoiceAttachment[]; // multiple attached images
  attachmentUrl?: string;   // legacy single image (read-only fallback, no longer written)
  attachmentPath?: string;  // legacy single image storage path
}

export interface InvoiceAttachment {
  url: string;   // Firebase Storage download URL
  path: string;  // Storage path, kept so the file can be deleted later
}

export interface Expense {
  id: string;
  description: string;
  amount: number;
  category: string;
  date: number;
  approved: boolean;
  addedBy: string;
  paymentMethod: 'CASH' | 'BANK';
}

export interface DoctorPayment {
  id: string;
  doctorId: string;
  amount: number;
  date: number;
  paymentMethod: 'CASH' | 'BANK';
  note: string;
  invoiceId?: string;
}

export interface ClinicSettings {
  language: 'en' | 'ar';
  currency: string;
  currencySymbol: string;
  clinicName?: string;
  clinicPhone?: string;
  clinicAddress?: string;
  clinicEmail?: string;
  logoUrl?: string;
}

export interface ClinicState {
  users: User[];
  services: Service[];
  doctors: Doctor[];
  invoices: Invoice[];
  expenses: Expense[];
  doctorPayments: DoctorPayment[];
  queue: QueueItem[];
  expenseCategories: string[];
  balanceCash: number;
  balanceBank: number;
  settings: ClinicSettings;
}
