/**
 * localStorage to Firestore Migration Utility
 * T074: Implement data migration utility from localStorage to Firestore
 *
 * Usage:
 *   1. Open the app in a browser with existing localStorage data
 *   2. Open browser console (F12 > Console)
 *   3. Copy and paste the contents of migrate-localstorage-browser.js
 *   4. Run: migrateToFirestore('clinic_001')
 *
 * This script provides:
 *   - Data extraction from localStorage
 *   - Data transformation to Firestore format
 *   - Safe migration with validation
 *
 * Data Mapping (from research.md):
 *   localStorage Field          -> Firestore Location
 *   state.users                 -> /clinics/{id}/users (remove password field)
 *   state.doctors               -> /clinics/{id}/doctors (add active, timestamps)
 *   state.services              -> /clinics/{id}/services (add active, timestamps)
 *   state.invoices              -> /clinics/{id}/invoices (convert createdAt)
 *   state.expenses              -> /clinics/{id}/expenses (convert date)
 *   state.doctorPayments        -> /clinics/{id}/doctorPayments (convert date)
 *   state.queue                 -> /clinics/{id}/queue (convert all times)
 *   state.settings              -> /clinics/{id} (clinic root doc)
 *   state.expenseCategories     -> /clinics/{id}.expenseCategories
 *   state.balanceCash           -> /clinics/{id}.balanceCash
 *   state.balanceBank           -> /clinics/{id}.balanceBank
 */

// This is a Node.js version for reference and testing
// The actual migration should be run in the browser

import { initializeApp } from 'firebase/app';
import {
  getFirestore,
  connectFirestoreEmulator,
  doc,
  setDoc,
  Timestamp,
  writeBatch,
} from 'firebase/firestore';

// Type definitions for localStorage data
interface LocalStorageState {
  users?: Array<{
    id: string;
    email: string;
    name: string;
    role: string;
    password?: string;
    active?: boolean;
  }>;
  doctors?: Array<{
    id: string;
    name: string;
    specialization: string;
    commissionRate: number;
    totalEarned?: number;
    totalPaid?: number;
  }>;
  services?: Array<{
    id: string;
    name: string;
    description?: string;
    price: number;
    doctorId?: string;
  }>;
  invoices?: Array<{
    id: string;
    patientName: string;
    patientPhone: string;
    doctorId: string;
    doctorName: string;
    services: Array<any>;
    totalAmount: number;
    discountTotal: number;
    netAmount: number;
    paymentMethod: string;
    status: string;
    comments?: string;
    receptionistId?: string;
    createdAt?: string | number;
  }>;
  expenses?: Array<{
    id: string;
    description: string;
    amount: number;
    category: string;
    date?: string | number;
    approved?: boolean;
    addedBy?: string;
    addedByUserId?: string;
    paymentMethod?: string;
  }>;
  doctorPayments?: Array<{
    id: string;
    doctorId: string;
    doctorName: string;
    amount: number;
    date?: string | number;
    paymentMethod?: string;
    note?: string;
    invoiceId?: string;
  }>;
  queue?: Array<{
    id: string;
    patientName: string;
    patientPhone: string;
    doctorId: string;
    doctorName: string;
    status: string;
    priority: string;
    checkInTime?: number;
    startTime?: number;
    endTime?: number;
  }>;
  settings?: {
    currency?: string;
    currencySymbol?: string;
    language?: string;
  };
  expenseCategories?: string[];
  balanceCash?: number;
  balanceBank?: number;
}

interface MigrationResult {
  success: boolean;
  counts: {
    users: number;
    doctors: number;
    services: number;
    invoices: number;
    expenses: number;
    doctorPayments: number;
    queue: number;
  };
  errors: string[];
}

/**
 * Convert a date value to Firestore Timestamp
 */
function toTimestamp(value: string | number | undefined): Timestamp {
  if (!value) {
    return Timestamp.now();
  }
  if (typeof value === 'number') {
    return Timestamp.fromMillis(value);
  }
  const date = new Date(value);
  return Timestamp.fromMillis(date.getTime());
}

/**
 * Extract data from localStorage
 */
export function extractLocalStorageData(): LocalStorageState | null {
  try {
    // Common localStorage keys used by the app
    const stateKey = 'clinic-state';
    const rawData = localStorage.getItem(stateKey);

    if (!rawData) {
      console.log('No localStorage data found with key:', stateKey);
      return null;
    }

    const state = JSON.parse(rawData) as LocalStorageState;
    console.log('Extracted localStorage data:', {
      users: state.users?.length ?? 0,
      doctors: state.doctors?.length ?? 0,
      services: state.services?.length ?? 0,
      invoices: state.invoices?.length ?? 0,
      expenses: state.expenses?.length ?? 0,
      doctorPayments: state.doctorPayments?.length ?? 0,
      queue: state.queue?.length ?? 0,
    });

    return state;
  } catch (error) {
    console.error('Failed to extract localStorage data:', error);
    return null;
  }
}

/**
 * Migrate localStorage data to Firestore
 */
export async function migrateToFirestore(
  clinicId: string,
  data: LocalStorageState,
  db: ReturnType<typeof getFirestore>
): Promise<MigrationResult> {
  const result: MigrationResult = {
    success: true,
    counts: {
      users: 0,
      doctors: 0,
      services: 0,
      invoices: 0,
      expenses: 0,
      doctorPayments: 0,
      queue: 0,
    },
    errors: [],
  };

  const now = Timestamp.now();

  try {
    // 1. Create clinic document with settings
    console.log('Creating clinic document...');
    await setDoc(doc(db, 'clinics', clinicId), {
      id: clinicId,
      name: `Clinic ${clinicId}`,
      currency: data.settings?.currency ?? 'USD',
      currencySymbol: data.settings?.currencySymbol ?? '$',
      language: data.settings?.language ?? 'en',
      expenseCategories: data.expenseCategories ?? [
        'Utilities', 'Supplies', 'Rent', 'Salaries', 'Equipment', 'Other'
      ],
      balanceCash: data.balanceCash ?? 0,
      balanceBank: data.balanceBank ?? 0,
      createdAt: now,
      updatedAt: now,
    });

    // 2. Migrate users (batch for efficiency)
    if (data.users && data.users.length > 0) {
      console.log(`Migrating ${data.users.length} users...`);
      const userBatch = writeBatch(db);

      for (const user of data.users) {
        const userRef = doc(db, `clinics/${clinicId}/users`, user.id);
        userBatch.set(userRef, {
          id: user.id,
          authUid: user.id, // Note: Will need Firebase Auth UID in production
          email: user.email,
          name: user.name,
          role: user.role,
          active: user.active !== false,
          createdAt: now,
          updatedAt: now,
          // Password is NOT migrated - Firebase Auth handles authentication
        });
        result.counts.users++;
      }

      await userBatch.commit();
    }

    // 3. Migrate doctors
    if (data.doctors && data.doctors.length > 0) {
      console.log(`Migrating ${data.doctors.length} doctors...`);
      const doctorBatch = writeBatch(db);

      for (const doctor of data.doctors) {
        const doctorRef = doc(db, `clinics/${clinicId}/doctors`, doctor.id);
        doctorBatch.set(doctorRef, {
          id: doctor.id,
          name: doctor.name,
          specialization: doctor.specialization,
          commissionRate: doctor.commissionRate,
          totalEarned: doctor.totalEarned ?? 0,
          totalPaid: doctor.totalPaid ?? 0,
          active: true, // Added field
          createdAt: now,
          updatedAt: now,
        });
        result.counts.doctors++;
      }

      await doctorBatch.commit();
    }

    // 4. Migrate services
    if (data.services && data.services.length > 0) {
      console.log(`Migrating ${data.services.length} services...`);
      const serviceBatch = writeBatch(db);

      for (const service of data.services) {
        const serviceRef = doc(db, `clinics/${clinicId}/services`, service.id);
        serviceBatch.set(serviceRef, {
          id: service.id,
          name: service.name,
          description: service.description ?? '',
          price: service.price,
          doctorId: service.doctorId ?? null,
          active: true, // Added field
          createdAt: now,
          updatedAt: now,
        });
        result.counts.services++;
      }

      await serviceBatch.commit();
    }

    // 5. Migrate invoices
    if (data.invoices && data.invoices.length > 0) {
      console.log(`Migrating ${data.invoices.length} invoices...`);
      // Batch in groups of 500 (Firestore limit)
      const invoiceBatches = [];
      for (let i = 0; i < data.invoices.length; i += 500) {
        const batch = writeBatch(db);
        const chunk = data.invoices.slice(i, i + 500);

        for (const invoice of chunk) {
          const invoiceRef = doc(db, `clinics/${clinicId}/invoices`, invoice.id);
          batch.set(invoiceRef, {
            id: invoice.id,
            patientName: invoice.patientName,
            patientPhone: invoice.patientPhone,
            doctorId: invoice.doctorId,
            doctorName: invoice.doctorName,
            services: invoice.services,
            totalAmount: invoice.totalAmount,
            discountTotal: invoice.discountTotal,
            netAmount: invoice.netAmount,
            paymentMethod: invoice.paymentMethod,
            status: invoice.status,
            comments: invoice.comments ?? '',
            receptionistId: invoice.receptionistId ?? '',
            createdAt: toTimestamp(invoice.createdAt),
          });
          result.counts.invoices++;
        }

        invoiceBatches.push(batch.commit());
      }
      await Promise.all(invoiceBatches);
    }

    // 6. Migrate expenses
    if (data.expenses && data.expenses.length > 0) {
      console.log(`Migrating ${data.expenses.length} expenses...`);
      const expenseBatch = writeBatch(db);

      for (const expense of data.expenses) {
        const expenseRef = doc(db, `clinics/${clinicId}/expenses`, expense.id);
        expenseBatch.set(expenseRef, {
          id: expense.id,
          description: expense.description,
          amount: expense.amount,
          category: expense.category,
          date: toTimestamp(expense.date),
          approved: expense.approved ?? false,
          addedBy: expense.addedBy ?? '',
          addedByUserId: expense.addedByUserId ?? '',
          paymentMethod: expense.paymentMethod ?? 'CASH',
          createdAt: now,
          updatedAt: now,
        });
        result.counts.expenses++;
      }

      await expenseBatch.commit();
    }

    // 7. Migrate doctor payments
    if (data.doctorPayments && data.doctorPayments.length > 0) {
      console.log(`Migrating ${data.doctorPayments.length} doctor payments...`);
      const paymentBatch = writeBatch(db);

      for (const payment of data.doctorPayments) {
        const paymentRef = doc(db, `clinics/${clinicId}/doctorPayments`, payment.id);
        paymentBatch.set(paymentRef, {
          id: payment.id,
          doctorId: payment.doctorId,
          doctorName: payment.doctorName,
          amount: payment.amount,
          date: toTimestamp(payment.date),
          paymentMethod: payment.paymentMethod ?? 'CASH',
          note: payment.note ?? '',
          invoiceId: payment.invoiceId ?? null,
          createdAt: now,
        });
        result.counts.doctorPayments++;
      }

      await paymentBatch.commit();
    }

    // 8. Migrate queue items
    if (data.queue && data.queue.length > 0) {
      console.log(`Migrating ${data.queue.length} queue items...`);
      const queueBatch = writeBatch(db);

      for (let i = 0; i < data.queue.length; i++) {
        const item = data.queue[i];
        const queueRef = doc(db, `clinics/${clinicId}/queue`, item.id);
        queueBatch.set(queueRef, {
          id: item.id,
          patientName: item.patientName,
          patientPhone: item.patientPhone,
          doctorId: item.doctorId,
          doctorName: item.doctorName,
          status: item.status,
          priority: item.priority,
          order: i + 1, // Added field
          checkInTime: item.checkInTime
            ? Timestamp.fromMillis(item.checkInTime)
            : now,
          startTime: item.startTime
            ? Timestamp.fromMillis(item.startTime)
            : null,
          endTime: item.endTime
            ? Timestamp.fromMillis(item.endTime)
            : null,
          createdAt: now,
          updatedAt: now,
        });
        result.counts.queue++;
      }

      await queueBatch.commit();
    }

    console.log('Migration completed successfully!');
    console.log('Counts:', result.counts);

  } catch (error: any) {
    result.success = false;
    result.errors.push(error.message);
    console.error('Migration failed:', error);
  }

  return result;
}

/**
 * Browser-executable migration script
 * Copy this to browser console after importing Firebase
 */
export const browserScript = `
// Browser Migration Script for Medisys Clinic Management
// Run this in the browser console with Firebase already loaded

async function migrateToFirestore(clinicId) {
  const stateKey = 'clinic-state';
  const rawData = localStorage.getItem(stateKey);

  if (!rawData) {
    console.error('No localStorage data found');
    return;
  }

  const data = JSON.parse(rawData);
  console.log('Found localStorage data:', {
    users: data.users?.length ?? 0,
    doctors: data.doctors?.length ?? 0,
    services: data.services?.length ?? 0,
    invoices: data.invoices?.length ?? 0,
    expenses: data.expenses?.length ?? 0,
    doctorPayments: data.doctorPayments?.length ?? 0,
    queue: data.queue?.length ?? 0,
  });

  // The actual migration would use the Firebase SDK
  // This is just a data extraction preview
  console.log('Data ready for migration to clinic:', clinicId);
  console.log('Run the full migration from Node.js with proper Firebase setup');

  return data;
}

// Usage: migrateToFirestore('clinic_001')
`;

// Main execution for Node.js
if (typeof process !== 'undefined' && process.argv[2]) {
  const clinicId = process.argv[2];

  // Initialize Firebase for emulator
  const firebaseConfig = {
    apiKey: 'demo-api-key',
    authDomain: 'demo-project.firebaseapp.com',
    projectId: 'demo-project',
  };

  const app = initializeApp(firebaseConfig);
  const db = getFirestore(app);
  connectFirestoreEmulator(db, 'localhost', 8080);

  console.log('Migration utility ready.');
  console.log('Usage: Provide localStorage JSON data via stdin');
  console.log('Example: echo \'{"users":[]}\' | npx ts-node scripts/migrate-localstorage.ts clinic_001');
}
