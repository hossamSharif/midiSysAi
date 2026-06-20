/**
 * Firestore CRUD Operations Service
 * T009: Create Firestore operations service (CRUD helpers)
 * FR-003: Firestore as primary database for all clinic data
 * FR-004: Multi-tenant data isolation with clinicId paths
 */

import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  onSnapshot,
  QueryConstraint,
  DocumentData,
  Timestamp,
  WriteBatch,
  writeBatch,
  increment,
} from 'firebase/firestore';
import { db } from './config';
import { parseFirebaseError, AppError } from './errors';

/**
 * Result type for Firestore operations
 */
export interface FirestoreResult<T> {
  success: boolean;
  data?: T;
  error?: AppError;
}

/**
 * Get the tenant-prefixed collection path
 * FR-004: All data paths follow /clinics/{clinicId}/{collection}
 */
export function getCollectionPath(clinicId: string, collectionName: string): string {
  return `clinics/${clinicId}/${collectionName}`;
}

/**
 * Get a document by ID
 */
export async function getDocument<T>(
  clinicId: string,
  collectionName: string,
  docId: string,
  language: 'en' | 'ar' = 'en'
): Promise<FirestoreResult<T>> {
  try {
    const docRef = doc(db, getCollectionPath(clinicId, collectionName), docId);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
      return {
        success: true,
        data: { id: docSnap.id, ...docSnap.data() } as T,
      };
    }

    return {
      success: false,
      error: {
        code: 'not-found',
        message: language === 'ar' ? 'البيانات المطلوبة غير موجودة.' : 'The requested data was not found.',
      },
    };
  } catch (error) {
    return {
      success: false,
      error: parseFirebaseError(error, language),
    };
  }
}

/**
 * Get all documents in a collection with optional query constraints
 */
export async function getDocuments<T>(
  clinicId: string,
  collectionName: string,
  constraints: QueryConstraint[] = [],
  language: 'en' | 'ar' = 'en'
): Promise<FirestoreResult<T[]>> {
  try {
    const collRef = collection(db, getCollectionPath(clinicId, collectionName));
    const q = constraints.length > 0 ? query(collRef, ...constraints) : query(collRef);
    const querySnapshot = await getDocs(q);

    const documents: T[] = [];
    querySnapshot.forEach((doc) => {
      documents.push({ id: doc.id, ...doc.data() } as T);
    });

    return {
      success: true,
      data: documents,
    };
  } catch (error) {
    return {
      success: false,
      error: parseFirebaseError(error, language),
    };
  }
}

/**
 * Create a new document with auto-generated ID
 */
export async function createDocument<T extends DocumentData>(
  clinicId: string,
  collectionName: string,
  data: Omit<T, 'id'>,
  language: 'en' | 'ar' = 'en'
): Promise<FirestoreResult<T>> {
  try {
    const collRef = collection(db, getCollectionPath(clinicId, collectionName));
    const docRef = doc(collRef);
    const timestamp = Timestamp.now();

    // Strip undefined values — Firestore rejects them
    const cleanData: Record<string, any> = {};
    for (const [key, value] of Object.entries(data as Record<string, any>)) {
      if (value !== undefined) {
        cleanData[key] = value;
      }
    }

    const documentData = {
      ...cleanData,
      createdAt: timestamp,
      updatedAt: timestamp,
    };

    await setDoc(docRef, documentData);

    return {
      success: true,
      data: { id: docRef.id, ...documentData } as unknown as T,
    };
  } catch (error) {
    return {
      success: false,
      error: parseFirebaseError(error, language),
    };
  }
}

/**
 * Create a document with a specific ID
 */
export async function setDocument<T extends DocumentData>(
  clinicId: string,
  collectionName: string,
  docId: string,
  data: Omit<T, 'id'>,
  language: 'en' | 'ar' = 'en'
): Promise<FirestoreResult<T>> {
  try {
    const docRef = doc(db, getCollectionPath(clinicId, collectionName), docId);
    const timestamp = Timestamp.now();

    const documentData = {
      ...data,
      updatedAt: timestamp,
    };

    await setDoc(docRef, documentData, { merge: true });

    return {
      success: true,
      data: { id: docId, ...documentData } as unknown as T,
    };
  } catch (error) {
    return {
      success: false,
      error: parseFirebaseError(error, language),
    };
  }
}

/**
 * Update an existing document
 */
export async function updateDocument<T extends DocumentData>(
  clinicId: string,
  collectionName: string,
  docId: string,
  data: Partial<T>,
  language: 'en' | 'ar' = 'en'
): Promise<FirestoreResult<void>> {
  try {
    const docRef = doc(db, getCollectionPath(clinicId, collectionName), docId);
    const timestamp = Timestamp.now();

    // Strip undefined values — Firestore rejects them
    const cleanData: Record<string, any> = {};
    for (const [key, value] of Object.entries(data as Record<string, any>)) {
      if (value !== undefined) {
        cleanData[key] = value;
      }
    }

    await updateDoc(docRef, {
      ...cleanData,
      updatedAt: timestamp,
    });

    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: parseFirebaseError(error, language),
    };
  }
}

/**
 * Delete a document
 */
export async function deleteDocument(
  clinicId: string,
  collectionName: string,
  docId: string,
  language: 'en' | 'ar' = 'en'
): Promise<FirestoreResult<void>> {
  try {
    const docRef = doc(db, getCollectionPath(clinicId, collectionName), docId);
    await deleteDoc(docRef);

    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: parseFirebaseError(error, language),
    };
  }
}

/**
 * Subscribe to real-time updates for a collection
 * FR-006: Real-time listeners for queue collection
 */
export interface SnapshotMetadata {
  fromCache: boolean;
  hasPendingWrites: boolean;
}

export function subscribeToCollection<T>(
  clinicId: string,
  collectionName: string,
  callback: (data: T[], metadata: SnapshotMetadata) => void,
  constraints: QueryConstraint[] = [],
  onError?: (error: AppError) => void
): () => void {
  const collRef = collection(db, getCollectionPath(clinicId, collectionName));
  const q = constraints.length > 0 ? query(collRef, ...constraints) : query(collRef);

  return onSnapshot(
    q,
    (snapshot) => {
      const documents: T[] = [];
      snapshot.forEach((doc) => {
        documents.push({ id: doc.id, ...doc.data() } as T);
      });
      callback(documents, {
        fromCache: snapshot.metadata.fromCache,
        hasPendingWrites: snapshot.metadata.hasPendingWrites,
      });
    },
    (error) => {
      if (onError) {
        onError(parseFirebaseError(error));
      }
    }
  );
}

/**
 * Subscribe to real-time updates for a single document
 */
export function subscribeToDocument<T>(
  clinicId: string,
  collectionName: string,
  docId: string,
  callback: (data: T | null) => void,
  onError?: (error: AppError) => void
): () => void {
  const docRef = doc(db, getCollectionPath(clinicId, collectionName), docId);

  return onSnapshot(
    docRef,
    (snapshot) => {
      if (snapshot.exists()) {
        callback({ id: snapshot.id, ...snapshot.data() } as T);
      } else {
        callback(null);
      }
    },
    (error) => {
      if (onError) {
        onError(parseFirebaseError(error));
      }
    }
  );
}

/**
 * Batch write for multiple operations
 * Useful for atomic updates across documents
 */
export function createBatch(): WriteBatch {
  return writeBatch(db);
}

/**
 * Commit a batch of operations
 */
export async function commitBatch(
  batch: WriteBatch,
  language: 'en' | 'ar' = 'en'
): Promise<FirestoreResult<void>> {
  try {
    await batch.commit();
    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: parseFirebaseError(error, language),
    };
  }
}

/**
 * Re-export query helpers for use in components
 */
export { where, orderBy, query, Timestamp };

// =============================================================================
// T026-T032: Entity-Specific CRUD Operations with Business Logic
// =============================================================================

import type {
  Doctor,
  Service,
  Invoice,
  Expense,
  DoctorPayment,
  ClinicSettings,
  QueueItem,
  QueueStatus,
  PriorityLevel,
} from '../../types';

/**
 * Clinic document data structure for Firestore
 */
export interface ClinicDocument {
  id: string;
  name: string;
  currency: string;
  currencySymbol: string;
  language: 'en' | 'ar';
  expenseCategories: string[];
  balanceCash: number;
  balanceBank: number;
  clinicName?: string;
  clinicPhone?: string;
  clinicAddress?: string;
  clinicEmail?: string;
  logoUrl?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

// -----------------------------------------------------------------------------
// T026: Clinic Document Operations
// -----------------------------------------------------------------------------

/**
 * Get the clinic document (root document containing settings and balances)
 */
export async function getClinicDocument(
  clinicId: string,
  language: 'en' | 'ar' = 'en'
): Promise<FirestoreResult<ClinicDocument>> {
  try {
    const docRef = doc(db, 'clinics', clinicId);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
      return {
        success: true,
        data: { id: docSnap.id, ...docSnap.data() } as ClinicDocument,
      };
    }

    return {
      success: false,
      error: {
        code: 'not-found',
        message: language === 'ar' ? 'بيانات العيادة غير موجودة.' : 'Clinic data was not found.',
      },
    };
  } catch (error) {
    return {
      success: false,
      error: parseFirebaseError(error, language),
    };
  }
}

/**
 * Update clinic settings (language, currency, etc.)
 */
export async function updateClinicSettings(
  clinicId: string,
  settings: Partial<ClinicSettings>,
  language: 'en' | 'ar' = 'en'
): Promise<FirestoreResult<void>> {
  try {
    const docRef = doc(db, 'clinics', clinicId);
    const timestamp = Timestamp.now();

    // Use setDoc with merge to create document if it doesn't exist
    await setDoc(docRef, {
      ...settings,
      updatedAt: timestamp,
    }, { merge: true });

    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: parseFirebaseError(error, language),
    };
  }
}

/**
 * Update clinic balances (cash/bank)
 */
export async function updateClinicBalances(
  clinicId: string,
  balanceCash: number,
  balanceBank: number,
  language: 'en' | 'ar' = 'en'
): Promise<FirestoreResult<void>> {
  try {
    const docRef = doc(db, 'clinics', clinicId);
    const timestamp = Timestamp.now();

    // Use setDoc with merge to create document if it doesn't exist
    await setDoc(docRef, {
      balanceCash,
      balanceBank,
      updatedAt: timestamp,
    }, { merge: true });

    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: parseFirebaseError(error, language),
    };
  }
}

/**
 * Update expense categories
 */
export async function updateExpenseCategories(
  clinicId: string,
  categories: string[],
  language: 'en' | 'ar' = 'en'
): Promise<FirestoreResult<void>> {
  try {
    const docRef = doc(db, 'clinics', clinicId);
    const timestamp = Timestamp.now();

    // Use setDoc with merge to create document if it doesn't exist
    await setDoc(docRef, {
      expenseCategories: categories,
      updatedAt: timestamp,
    }, { merge: true });

    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: parseFirebaseError(error, language),
    };
  }
}

/**
 * Subscribe to clinic document changes (for real-time balance updates)
 */
export function subscribeToClinicDocument(
  clinicId: string,
  callback: (data: ClinicDocument | null) => void,
  onError?: (error: AppError) => void
): () => void {
  const docRef = doc(db, 'clinics', clinicId);

  return onSnapshot(
    docRef,
    (snapshot) => {
      if (snapshot.exists()) {
        callback({ id: snapshot.id, ...snapshot.data() } as ClinicDocument);
      } else {
        callback(null);
      }
    },
    (error) => {
      if (onError) {
        onError(parseFirebaseError(error));
      }
    }
  );
}

// -----------------------------------------------------------------------------
// T029 + T032: Invoice Operations with Balance Calculation
// -----------------------------------------------------------------------------

/**
 * Commission map entry for multi-doctor invoice support
 * Uses server-side increment() - no need for currentEarned snapshot
 */
export interface CommissionEntry {
  doctorId: string;
  amount: number;
}

/**
 * Create an invoice with atomic updates to doctor earnings and clinic balance
 * T029: Invoice CRUD + T032: Balance calculation
 * Uses server-side increment() to avoid stale-state race conditions
 */
export async function createInvoiceWithBalanceUpdate(
  clinicId: string,
  invoice: Omit<Invoice, 'id'>,
  commissions: CommissionEntry[],
  queueItem?: Omit<QueueItem, 'id'>,
  language: 'en' | 'ar' = 'en'
): Promise<FirestoreResult<Invoice>> {
  try {
    // Compute the next WAITING order BEFORE opening the batch (queries can't run
    // inside a batch). Mirrors the logic in createQueueItem.
    let nextQueueOrder = 0;
    if (queueItem) {
      const queueCollRef = collection(db, getCollectionPath(clinicId, 'queue'));
      const waitingQuery = query(
        queueCollRef,
        where('status', '==', 'WAITING'),
        orderBy('order', 'desc')
      );
      const waitingSnapshot = await getDocs(waitingQuery);
      const maxOrder = waitingSnapshot.empty ? 0 : (waitingSnapshot.docs[0].data().order ?? 0);
      nextQueueOrder = maxOrder + 1;
    }

    const batch = writeBatch(db);
    const timestamp = Timestamp.now();

    // Pre-allocate the queue ref (if any) so the invoice can store a direct link
    // back to its waiting-list entry. Both writes commit in the same batch below.
    const queueRef = queueItem
      ? doc(collection(db, getCollectionPath(clinicId, 'queue')))
      : null;

    // 1. Create the invoice
    const invoiceRef = doc(collection(db, getCollectionPath(clinicId, 'invoices')));
    const invoiceData = {
      ...invoice,
      // Honor the client-supplied invoice date (user-selectable); fall back to now.
      createdAt: typeof invoice.createdAt === 'number'
        ? Timestamp.fromMillis(invoice.createdAt)
        : timestamp,
      // Link to the companion queue entry so the invoice list can manage it directly.
      ...(queueRef ? { queueItemId: queueRef.id } : {}),
    };
    batch.set(invoiceRef, invoiceData);

    // 2. Update each doctor's totalEarned (atomic server-side increment)
    for (const entry of commissions) {
      const doctorRef = doc(db, getCollectionPath(clinicId, 'doctors'), entry.doctorId);
      batch.update(doctorRef, {
        totalEarned: increment(entry.amount),
        updatedAt: timestamp,
      });
    }

    // 3. Update clinic balance based on payment method (only if PAID)
    if (invoice.status === 'PAID') {
      const clinicRef = doc(db, 'clinics', clinicId);
      if (invoice.paymentMethod === 'CASH') {
        batch.update(clinicRef, {
          balanceCash: increment(invoice.netAmount),
          updatedAt: timestamp,
        });
      } else {
        batch.update(clinicRef, {
          balanceBank: increment(invoice.netAmount),
          updatedAt: timestamp,
        });
      }
    }

    // 4. Add the patient to the waiting list (same batch → atomic with invoice)
    if (queueItem && queueRef) {
      batch.set(queueRef, {
        ...toFirestoreQueueItem(queueItem),
        order: nextQueueOrder,
        createdAt: timestamp,
        updatedAt: timestamp,
      });
    }

    await batch.commit();

    return {
      success: true,
      data: { id: invoiceRef.id, ...invoiceData } as unknown as Invoice,
    };
  } catch (error) {
    return {
      success: false,
      error: parseFirebaseError(error, language),
    };
  }
}

/**
 * Update an invoice with atomic rollback of old commissions/balance and apply new ones
 * Uses server-side increment() to avoid stale-state race conditions
 */
export async function updateInvoiceWithBalanceUpdate(
  clinicId: string,
  invoiceId: string,
  updatedInvoice: Partial<Invoice>,
  oldCommissions: CommissionEntry[],
  newCommissions: CommissionEntry[],
  oldInvoice: Invoice,
  language: 'en' | 'ar' = 'en'
): Promise<FirestoreResult<void>> {
  try {
    const batch = writeBatch(db);
    const timestamp = Timestamp.now();

    // 1. Update the invoice document
    const invoiceRef = doc(db, getCollectionPath(clinicId, 'invoices'), invoiceId);
    const invoiceUpdate: Record<string, any> = {
      ...updatedInvoice,
      updatedAt: timestamp,
    };
    // Store an edited invoice date as a Timestamp, consistent with creation.
    if (typeof updatedInvoice.createdAt === 'number') {
      invoiceUpdate.createdAt = Timestamp.fromMillis(updatedInvoice.createdAt);
    }
    batch.update(invoiceRef, invoiceUpdate);

    // 2. Build a combined doctor earnings delta map
    // Rollback old commissions, apply new ones
    const earningsDelta: Record<string, number> = {};

    for (const entry of oldCommissions) {
      earningsDelta[entry.doctorId] = (earningsDelta[entry.doctorId] || 0) - entry.amount;
    }
    for (const entry of newCommissions) {
      earningsDelta[entry.doctorId] = (earningsDelta[entry.doctorId] || 0) + entry.amount;
    }

    for (const [doctorId, delta] of Object.entries(earningsDelta)) {
      if (delta !== 0) {
        const doctorRef = doc(db, getCollectionPath(clinicId, 'doctors'), doctorId);
        batch.update(doctorRef, {
          totalEarned: increment(delta),
          updatedAt: timestamp,
        });
      }
    }

    // 3. Compute balance delta: rollback old, apply new (using increment)
    let cashDelta = 0;
    let bankDelta = 0;

    if (oldInvoice.status === 'PAID') {
      if (oldInvoice.paymentMethod === 'CASH') cashDelta -= oldInvoice.netAmount;
      else bankDelta -= oldInvoice.netAmount;
    }

    const newStatus = (updatedInvoice.status ?? oldInvoice.status);
    const newNetAmount = (updatedInvoice.netAmount ?? oldInvoice.netAmount);
    const newPaymentMethod = (updatedInvoice.paymentMethod ?? oldInvoice.paymentMethod);

    if (newStatus === 'PAID') {
      if (newPaymentMethod === 'CASH') cashDelta += newNetAmount;
      else bankDelta += newNetAmount;
    }

    if (cashDelta !== 0 || bankDelta !== 0) {
      const clinicRef = doc(db, 'clinics', clinicId);
      const clinicUpdate: Record<string, any> = { updatedAt: timestamp };
      if (cashDelta !== 0) clinicUpdate.balanceCash = increment(cashDelta);
      if (bankDelta !== 0) clinicUpdate.balanceBank = increment(bankDelta);
      batch.update(clinicRef, clinicUpdate);
    }

    await batch.commit();

    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: parseFirebaseError(error, language),
    };
  }
}

/**
 * Delete an invoice with atomic rollback of doctor earnings and clinic balance
 * Uses server-side increment() to avoid stale-state race conditions
 */
export async function deleteInvoiceWithBalanceUpdate(
  clinicId: string,
  invoice: Invoice,
  commissions: CommissionEntry[],
  language: 'en' | 'ar' = 'en'
): Promise<FirestoreResult<void>> {
  try {
    const batch = writeBatch(db);
    const timestamp = Timestamp.now();

    // 1. Delete the invoice
    const invoiceRef = doc(db, getCollectionPath(clinicId, 'invoices'), invoice.id);
    batch.delete(invoiceRef);

    // 2. Rollback each doctor's earnings (atomic server-side decrement)
    for (const entry of commissions) {
      const doctorRef = doc(db, getCollectionPath(clinicId, 'doctors'), entry.doctorId);
      batch.update(doctorRef, {
        totalEarned: increment(-entry.amount),
        updatedAt: timestamp,
      });
    }

    // 3. Rollback clinic balance (only if invoice was PAID)
    if (invoice.status === 'PAID') {
      const clinicRef = doc(db, 'clinics', clinicId);
      if (invoice.paymentMethod === 'CASH') {
        batch.update(clinicRef, {
          balanceCash: increment(-invoice.netAmount),
          updatedAt: timestamp,
        });
      } else {
        batch.update(clinicRef, {
          balanceBank: increment(-invoice.netAmount),
          updatedAt: timestamp,
        });
      }
    }

    await batch.commit();

    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: parseFirebaseError(error, language),
    };
  }
}

// -----------------------------------------------------------------------------
// T031 + T032: Doctor Payment Operations with Balance Calculation
// -----------------------------------------------------------------------------

/**
 * Create a doctor payment with atomic updates to doctor totalPaid and clinic balance
 * T031: DoctorPayment CRUD + T032: Balance calculation
 * Uses server-side increment() to avoid stale-state race conditions
 */
export async function createDoctorPaymentWithBalanceUpdate(
  clinicId: string,
  payment: Omit<DoctorPayment, 'id'>,
  doctorId: string,
  language: 'en' | 'ar' = 'en'
): Promise<FirestoreResult<DoctorPayment>> {
  try {
    const batch = writeBatch(db);
    const timestamp = Timestamp.now();

    // 1. Create the payment
    const paymentRef = doc(collection(db, getCollectionPath(clinicId, 'doctorPayments')));
    const paymentData = {
      ...payment,
      createdAt: timestamp,
    };
    batch.set(paymentRef, paymentData);

    // 2. Update doctor's totalPaid (atomic server-side increment)
    const doctorRef = doc(db, getCollectionPath(clinicId, 'doctors'), doctorId);
    batch.update(doctorRef, {
      totalPaid: increment(payment.amount),
      updatedAt: timestamp,
    });

    // 3. Deduct from clinic balance based on payment method
    const clinicRef = doc(db, 'clinics', clinicId);
    if (payment.paymentMethod === 'CASH') {
      batch.update(clinicRef, {
        balanceCash: increment(-payment.amount),
        updatedAt: timestamp,
      });
    } else {
      batch.update(clinicRef, {
        balanceBank: increment(-payment.amount),
        updatedAt: timestamp,
      });
    }

    await batch.commit();

    return {
      success: true,
      data: { id: paymentRef.id, ...paymentData } as unknown as DoctorPayment,
    };
  } catch (error) {
    return {
      success: false,
      error: parseFirebaseError(error, language),
    };
  }
}

/**
 * Update a doctor payment (rollback old, apply new)
 * Uses server-side increment() to avoid stale-state race conditions
 */
export async function updateDoctorPaymentWithBalanceUpdate(
  clinicId: string,
  oldPayment: DoctorPayment,
  newPayment: DoctorPayment,
  doctorId: string,
  language: 'en' | 'ar' = 'en'
): Promise<FirestoreResult<void>> {
  try {
    const batch = writeBatch(db);
    const timestamp = Timestamp.now();

    // 1. Update the payment document
    const paymentRef = doc(db, getCollectionPath(clinicId, 'doctorPayments'), oldPayment.id);
    batch.update(paymentRef, {
      amount: newPayment.amount,
      paymentMethod: newPayment.paymentMethod,
      note: newPayment.note,
      invoiceId: newPayment.invoiceId || null,
      updatedAt: timestamp,
    });

    // 2. Calculate the difference in doctor's totalPaid (atomic increment)
    const paidDiff = newPayment.amount - oldPayment.amount;
    if (paidDiff !== 0) {
      const doctorRef = doc(db, getCollectionPath(clinicId, 'doctors'), doctorId);
      batch.update(doctorRef, {
        totalPaid: increment(paidDiff),
        updatedAt: timestamp,
      });
    }

    // 3. Compute balance delta: rollback old payment, apply new payment
    let cashDelta = 0;
    let bankDelta = 0;

    // Rollback old payment
    if (oldPayment.paymentMethod === 'CASH') cashDelta += oldPayment.amount;
    else bankDelta += oldPayment.amount;

    // Apply new payment
    if (newPayment.paymentMethod === 'CASH') cashDelta -= newPayment.amount;
    else bankDelta -= newPayment.amount;

    if (cashDelta !== 0 || bankDelta !== 0) {
      const clinicRef = doc(db, 'clinics', clinicId);
      const clinicUpdate: Record<string, any> = { updatedAt: timestamp };
      if (cashDelta !== 0) clinicUpdate.balanceCash = increment(cashDelta);
      if (bankDelta !== 0) clinicUpdate.balanceBank = increment(bankDelta);
      batch.update(clinicRef, clinicUpdate);
    }

    await batch.commit();

    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: parseFirebaseError(error, language),
    };
  }
}

/**
 * Delete a doctor payment with balance rollback
 * Uses server-side increment() to avoid stale-state race conditions
 */
export async function deleteDoctorPaymentWithBalanceUpdate(
  clinicId: string,
  payment: DoctorPayment,
  doctorId: string,
  language: 'en' | 'ar' = 'en'
): Promise<FirestoreResult<void>> {
  try {
    const batch = writeBatch(db);
    const timestamp = Timestamp.now();

    // 1. Delete the payment
    const paymentRef = doc(db, getCollectionPath(clinicId, 'doctorPayments'), payment.id);
    batch.delete(paymentRef);

    // 2. Rollback doctor's totalPaid (atomic server-side decrement)
    const doctorRef = doc(db, getCollectionPath(clinicId, 'doctors'), doctorId);
    batch.update(doctorRef, {
      totalPaid: increment(-payment.amount),
      updatedAt: timestamp,
    });

    // 3. Rollback clinic balance
    const clinicRef = doc(db, 'clinics', clinicId);
    if (payment.paymentMethod === 'CASH') {
      batch.update(clinicRef, {
        balanceCash: increment(payment.amount),
        updatedAt: timestamp,
      });
    } else {
      batch.update(clinicRef, {
        balanceBank: increment(payment.amount),
        updatedAt: timestamp,
      });
    }

    await batch.commit();

    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: parseFirebaseError(error, language),
    };
  }
}

// -----------------------------------------------------------------------------
// T030 + T032: Expense Operations with Balance Calculation
// -----------------------------------------------------------------------------

/**
 * Create an expense with balance update (if approved)
 * T030: Expense CRUD + T032: Balance calculation
 * Uses server-side increment() to avoid stale-state race conditions
 */
export async function createExpenseWithBalanceUpdate(
  clinicId: string,
  expense: Omit<Expense, 'id'>,
  language: 'en' | 'ar' = 'en'
): Promise<FirestoreResult<Expense>> {
  try {
    const batch = writeBatch(db);
    const timestamp = Timestamp.now();

    // 1. Create the expense
    const expenseRef = doc(collection(db, getCollectionPath(clinicId, 'expenses')));
    const expenseData = {
      ...expense,
      createdAt: timestamp,
      updatedAt: timestamp,
    };
    batch.set(expenseRef, expenseData);

    // 2. If approved, deduct from clinic balance (atomic server-side decrement)
    if (expense.approved) {
      const clinicRef = doc(db, 'clinics', clinicId);
      if (expense.paymentMethod === 'CASH') {
        batch.update(clinicRef, {
          balanceCash: increment(-expense.amount),
          updatedAt: timestamp,
        });
      } else {
        batch.update(clinicRef, {
          balanceBank: increment(-expense.amount),
          updatedAt: timestamp,
        });
      }
    }

    await batch.commit();

    return {
      success: true,
      data: { id: expenseRef.id, ...expenseData } as unknown as Expense,
    };
  } catch (error) {
    return {
      success: false,
      error: parseFirebaseError(error, language),
    };
  }
}

/**
 * Update expense approval status with balance adjustment
 * Uses server-side increment() to avoid stale-state race conditions
 */
export async function updateExpenseApprovalWithBalanceUpdate(
  clinicId: string,
  expense: Expense,
  newApproved: boolean,
  language: 'en' | 'ar' = 'en'
): Promise<FirestoreResult<void>> {
  try {
    // If approval status did not change, just update the document
    if (expense.approved === newApproved) {
      return updateDocument(clinicId, 'expenses', expense.id, { approved: newApproved }, language);
    }

    const batch = writeBatch(db);
    const timestamp = Timestamp.now();

    // 1. Update the expense
    const expenseRef = doc(db, getCollectionPath(clinicId, 'expenses'), expense.id);
    batch.update(expenseRef, {
      approved: newApproved,
      updatedAt: timestamp,
    });

    // 2. Adjust clinic balance (atomic server-side increment)
    const clinicRef = doc(db, 'clinics', clinicId);
    // Approving: deduct; Un-approving: add back
    const balanceDelta = newApproved ? -expense.amount : expense.amount;
    if (expense.paymentMethod === 'CASH') {
      batch.update(clinicRef, {
        balanceCash: increment(balanceDelta),
        updatedAt: timestamp,
      });
    } else {
      batch.update(clinicRef, {
        balanceBank: increment(balanceDelta),
        updatedAt: timestamp,
      });
    }

    await batch.commit();

    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: parseFirebaseError(error, language),
    };
  }
}

/**
 * Delete an expense with balance rollback (if it was approved)
 * Uses server-side increment() to avoid stale-state race conditions
 */
export async function deleteExpenseWithBalanceUpdate(
  clinicId: string,
  expense: Expense,
  language: 'en' | 'ar' = 'en'
): Promise<FirestoreResult<void>> {
  try {
    const batch = writeBatch(db);
    const timestamp = Timestamp.now();

    // 1. Delete the expense
    const expenseRef = doc(db, getCollectionPath(clinicId, 'expenses'), expense.id);
    batch.delete(expenseRef);

    // 2. If it was approved, rollback the balance (atomic server-side increment)
    if (expense.approved) {
      const clinicRef = doc(db, 'clinics', clinicId);
      if (expense.paymentMethod === 'CASH') {
        batch.update(clinicRef, {
          balanceCash: increment(expense.amount),
          updatedAt: timestamp,
        });
      } else {
        batch.update(clinicRef, {
          balanceBank: increment(expense.amount),
          updatedAt: timestamp,
        });
      }
    }

    await batch.commit();

    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: parseFirebaseError(error, language),
    };
  }
}

/**
 * Update an expense with atomic balance adjustment
 * Rolls back old balance impact, applies new balance impact
 * Uses server-side increment() to avoid stale-state race conditions
 */
export async function updateExpenseWithBalanceUpdate(
  clinicId: string,
  oldExpense: Expense,
  updates: Partial<Expense>,
  language: 'en' | 'ar' = 'en'
): Promise<FirestoreResult<void>> {
  try {
    const batch = writeBatch(db);
    const timestamp = Timestamp.now();

    // 1. Update the expense document
    const expenseRef = doc(db, getCollectionPath(clinicId, 'expenses'), oldExpense.id);
    batch.update(expenseRef, {
      ...updates,
      updatedAt: timestamp,
    });

    // 2. Compute balance delta: rollback old, apply new (using increment)
    let cashDelta = 0;
    let bankDelta = 0;

    // Rollback old if it was approved
    if (oldExpense.approved) {
      if (oldExpense.paymentMethod === 'CASH') cashDelta += oldExpense.amount;
      else bankDelta += oldExpense.amount;
    }

    // Apply new if still approved
    const newApproved = updates.approved ?? oldExpense.approved;
    if (newApproved) {
      const newAmount = updates.amount ?? oldExpense.amount;
      const newMethod = updates.paymentMethod ?? oldExpense.paymentMethod;
      if (newMethod === 'CASH') cashDelta -= newAmount;
      else bankDelta -= newAmount;
    }

    if (cashDelta !== 0 || bankDelta !== 0) {
      const clinicRef = doc(db, 'clinics', clinicId);
      const clinicUpdate: Record<string, any> = { updatedAt: timestamp };
      if (cashDelta !== 0) clinicUpdate.balanceCash = increment(cashDelta);
      if (bankDelta !== 0) clinicUpdate.balanceBank = increment(bankDelta);
      batch.update(clinicRef, clinicUpdate);
    }

    await batch.commit();

    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: parseFirebaseError(error, language),
    };
  }
}

// -----------------------------------------------------------------------------
// Balance Recalculation (Reconciliation)
// Recomputes balanceCash and balanceBank from all transaction data
// -----------------------------------------------------------------------------

/**
 * Recalculate clinic balances from source transactions.
 * Sums: + PAID invoices, - approved expenses, - doctor payments.
 * Writes the computed values to the clinic document.
 */
export async function recalculateBalances(
  clinicId: string,
  language: 'en' | 'ar' = 'en'
): Promise<FirestoreResult<{ balanceCash: number; balanceBank: number }>> {
  try {
    // Fetch all invoices
    const invoicesSnap = await getDocs(
      collection(db, getCollectionPath(clinicId, 'invoices'))
    );
    // Fetch all approved expenses
    const expensesSnap = await getDocs(
      collection(db, getCollectionPath(clinicId, 'expenses'))
    );
    // Fetch all doctor payments
    const paymentsSnap = await getDocs(
      collection(db, getCollectionPath(clinicId, 'doctorPayments'))
    );

    let balanceCash = 0;
    let balanceBank = 0;

    // + PAID invoices add to balance
    invoicesSnap.forEach((docSnap) => {
      const inv = docSnap.data();
      if (inv.status === 'PAID') {
        if (inv.paymentMethod === 'CASH') {
          balanceCash += inv.netAmount || 0;
        } else {
          balanceBank += inv.netAmount || 0;
        }
      }
    });

    // - Approved expenses subtract from balance
    expensesSnap.forEach((docSnap) => {
      const exp = docSnap.data();
      if (exp.approved) {
        if (exp.paymentMethod === 'CASH') {
          balanceCash -= exp.amount || 0;
        } else {
          balanceBank -= exp.amount || 0;
        }
      }
    });

    // - Doctor payments subtract from balance
    paymentsSnap.forEach((docSnap) => {
      const pay = docSnap.data();
      if (pay.paymentMethod === 'CASH') {
        balanceCash -= pay.amount || 0;
      } else {
        balanceBank -= pay.amount || 0;
      }
    });

    // Write the recalculated balances to the clinic document
    const clinicRef = doc(db, 'clinics', clinicId);
    const timestamp = Timestamp.now();
    await setDoc(clinicRef, {
      balanceCash,
      balanceBank,
      updatedAt: timestamp,
    }, { merge: true });

    return {
      success: true,
      data: { balanceCash, balanceBank },
    };
  } catch (error) {
    return {
      success: false,
      error: parseFirebaseError(error, language),
    };
  }
}

/**
 * Recalculate all doctors' totalEarned and totalPaid from source transactions.
 * totalEarned = sum of per-service commissions from all invoices
 * totalPaid = sum of all doctor payments
 */
export async function recalculateDoctorBalances(
  clinicId: string,
  language: 'en' | 'ar' = 'en'
): Promise<FirestoreResult<void>> {
  try {
    // Fetch all doctors
    const doctorsSnap = await getDocs(
      collection(db, getCollectionPath(clinicId, 'doctors'))
    );
    // Fetch all invoices
    const invoicesSnap = await getDocs(
      collection(db, getCollectionPath(clinicId, 'invoices'))
    );
    // Fetch all doctor payments
    const paymentsSnap = await getDocs(
      collection(db, getCollectionPath(clinicId, 'doctorPayments'))
    );

    // Build doctor commission rates map
    const doctorRates: Record<string, number> = {};
    doctorsSnap.forEach((docSnap) => {
      const d = docSnap.data();
      doctorRates[docSnap.id] = d.commissionRate || 0;
    });

    // Compute totalEarned per doctor from invoices
    const earned: Record<string, number> = {};
    invoicesSnap.forEach((docSnap) => {
      const inv = docSnap.data();
      const services = inv.services || [];
      for (const s of services) {
        const targetDoctorId = s.doctorId || inv.doctorId;
        const rate = doctorRates[targetDoctorId];
        if (rate !== undefined) {
          const netItem = (s.price || 0) - (s.discount || 0);
          const commission = (netItem * rate) / 100;
          earned[targetDoctorId] = (earned[targetDoctorId] || 0) + commission;
        }
      }
    });

    // Compute totalPaid per doctor from payments
    const paid: Record<string, number> = {};
    paymentsSnap.forEach((docSnap) => {
      const pay = docSnap.data();
      paid[pay.doctorId] = (paid[pay.doctorId] || 0) + (pay.amount || 0);
    });

    // Batch update all doctors
    const batch = writeBatch(db);
    const timestamp = Timestamp.now();

    doctorsSnap.forEach((docSnap) => {
      const doctorRef = doc(db, getCollectionPath(clinicId, 'doctors'), docSnap.id);
      batch.update(doctorRef, {
        totalEarned: earned[docSnap.id] || 0,
        totalPaid: paid[docSnap.id] || 0,
        updatedAt: timestamp,
      });
    });

    await batch.commit();

    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: parseFirebaseError(error, language),
    };
  }
}

// -----------------------------------------------------------------------------
// T043: Data Validation Helpers
// -----------------------------------------------------------------------------

/**
 * Validate doctor data before write
 */
export function validateDoctor(doctor: Partial<Doctor>): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (!doctor.name || doctor.name.trim().length === 0) {
    errors.push('Doctor name is required');
  } else if (doctor.name.length > 100) {
    errors.push('Doctor name must be 100 characters or less');
  }

  if (!doctor.specialization || doctor.specialization.trim().length === 0) {
    errors.push('Specialization is required');
  } else if (doctor.specialization.length > 100) {
    errors.push('Specialization must be 100 characters or less');
  }

  if (doctor.commissionRate !== undefined) {
    if (doctor.commissionRate < 0 || doctor.commissionRate > 100) {
      errors.push('Commission rate must be between 0 and 100');
    }
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Validate service data before write
 */
export function validateService(service: Partial<Service>): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (!service.name || service.name.trim().length === 0) {
    errors.push('Service name is required');
  } else if (service.name.length > 100) {
    errors.push('Service name must be 100 characters or less');
  }

  if (service.price !== undefined && service.price < 0) {
    errors.push('Price must be non-negative');
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Validate invoice data before write
 */
export function validateInvoice(invoice: Partial<Invoice>): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (!invoice.patientName || invoice.patientName.trim().length === 0) {
    errors.push('Patient name is required');
  } else if (invoice.patientName.length > 100) {
    errors.push('Patient name must be 100 characters or less');
  }

  if (!invoice.patientPhone || invoice.patientPhone.trim().length === 0) {
    errors.push('Patient phone is required');
  }

  if (!invoice.doctorId) {
    errors.push('Doctor is required');
  }

  if (!invoice.services || invoice.services.length === 0) {
    errors.push('At least one service is required');
  }

  if (invoice.netAmount !== undefined && invoice.netAmount < 0) {
    errors.push('Net amount must be non-negative');
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Validate expense data before write
 */
export function validateExpense(expense: Partial<Expense>): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (!expense.description || expense.description.trim().length === 0) {
    errors.push('Description is required');
  } else if (expense.description.length > 500) {
    errors.push('Description must be 500 characters or less');
  }

  if (expense.amount !== undefined && expense.amount <= 0) {
    errors.push('Amount must be positive');
  }

  if (!expense.category || expense.category.trim().length === 0) {
    errors.push('Category is required');
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Validate doctor payment data before write
 */
export function validateDoctorPayment(payment: Partial<DoctorPayment>): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (!payment.doctorId) {
    errors.push('Doctor is required');
  }

  if (payment.amount !== undefined && payment.amount <= 0) {
    errors.push('Amount must be positive');
  }

  return { valid: errors.length === 0, errors };
}

// =============================================================================
// T045-T049: Queue Operations with Real-Time Sync
// =============================================================================

/**
 * Firestore queue item data structure
 * T045: QueueItem CRUD operations
 */
export interface FirestoreQueueItem {
  id: string;
  patientName: string;
  patientPhone: string;
  doctorId: string;
  doctorName: string;
  status: QueueStatus;
  priority: PriorityLevel;
  order: number;
  checkInTime: Timestamp;
  startTime?: Timestamp;
  endTime?: Timestamp;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

/**
 * Convert app QueueItem to Firestore format
 * Note: Firestore doesn't accept undefined values, so optional fields are conditionally added
 */
function toFirestoreQueueItem(item: Omit<QueueItem, 'id'>): Omit<FirestoreQueueItem, 'id' | 'createdAt' | 'updatedAt'> {
  const result: Record<string, any> = {
    patientName: item.patientName,
    patientPhone: item.patientPhone,
    doctorId: item.doctorId,
    doctorName: item.doctorName,
    status: item.status,
    priority: item.priority,
    order: (item as any).order ?? 0,
    checkInTime: Timestamp.fromMillis(item.checkInTime),
  };

  // Only add optional timestamp fields if they have values (Firestore rejects undefined)
  if (item.startTime) {
    result.startTime = Timestamp.fromMillis(item.startTime);
  }
  if (item.endTime) {
    result.endTime = Timestamp.fromMillis(item.endTime);
  }

  return result as Omit<FirestoreQueueItem, 'id' | 'createdAt' | 'updatedAt'>;
}

/**
 * Safely convert a Firestore timestamp or number to milliseconds
 * Handles Firestore Timestamp objects, numbers, and Date objects
 */
function toMillis(value: any): number | undefined {
  if (value === null || value === undefined) return undefined;
  if (typeof value === 'number') return value;
  if (value instanceof Date) return value.getTime();
  if (typeof value?.toMillis === 'function') return value.toMillis();
  if (typeof value?.toDate === 'function') return value.toDate().getTime();
  return undefined;
}

/**
 * Convert Firestore queue item to app format
 */
export function fromFirestoreQueueItem(doc: FirestoreQueueItem): QueueItem & { order: number } {
  return {
    id: doc.id,
    patientName: doc.patientName,
    patientPhone: doc.patientPhone,
    doctorId: doc.doctorId,
    doctorName: doc.doctorName,
    status: doc.status,
    priority: doc.priority,
    order: doc.order ?? 0,
    checkInTime: toMillis(doc.checkInTime) ?? Date.now(),
    startTime: toMillis(doc.startTime),
    endTime: toMillis(doc.endTime),
  };
}

/**
 * T045: Get all queue items for a clinic
 */
export async function getQueueItems(
  clinicId: string,
  language: 'en' | 'ar' = 'en'
): Promise<FirestoreResult<(QueueItem & { order: number })[]>> {
  try {
    const collRef = collection(db, getCollectionPath(clinicId, 'queue'));
    const q = query(collRef, orderBy('status'), orderBy('order', 'asc'));
    const snapshot = await getDocs(q);

    const items: (QueueItem & { order: number })[] = [];
    snapshot.forEach((docSnap) => {
      const data = { id: docSnap.id, ...docSnap.data() } as FirestoreQueueItem;
      items.push(fromFirestoreQueueItem(data));
    });

    return { success: true, data: items };
  } catch (error) {
    return { success: false, error: parseFirebaseError(error, language) };
  }
}

/**
 * T045: Create a new queue item
 */
export async function createQueueItem(
  clinicId: string,
  item: Omit<QueueItem, 'id'>,
  language: 'en' | 'ar' = 'en'
): Promise<FirestoreResult<QueueItem & { order: number }>> {
  try {
    const timestamp = Timestamp.now();
    const collRef = collection(db, getCollectionPath(clinicId, 'queue'));

    // Get the next order number for WAITING items
    const waitingQuery = query(
      collRef,
      where('status', '==', 'WAITING'),
      orderBy('order', 'desc')
    );
    const waitingSnapshot = await getDocs(waitingQuery);
    const maxOrder = waitingSnapshot.empty ? 0 : (waitingSnapshot.docs[0].data().order ?? 0);

    const docRef = doc(collRef);
    const firestoreData = {
      ...toFirestoreQueueItem(item),
      order: maxOrder + 1,
      createdAt: timestamp,
      updatedAt: timestamp,
    };

    await setDoc(docRef, firestoreData);

    return {
      success: true,
      data: fromFirestoreQueueItem({ id: docRef.id, ...firestoreData } as FirestoreQueueItem),
    };
  } catch (error) {
    return { success: false, error: parseFirebaseError(error, language) };
  }
}

/**
 * T049: Update queue item status with appropriate timestamps
 * Implements status transitions: WAITING -> IN_PROGRESS -> COMPLETED/CANCELLED
 */
export async function updateQueueItemStatus(
  clinicId: string,
  itemId: string,
  newStatus: QueueStatus,
  language: 'en' | 'ar' = 'en'
): Promise<FirestoreResult<void>> {
  try {
    const docRef = doc(db, getCollectionPath(clinicId, 'queue'), itemId);
    const timestamp = Timestamp.now();

    const updates: Record<string, any> = {
      status: newStatus,
      updatedAt: timestamp,
    };

    // Set appropriate timestamps based on status transition
    if (newStatus === 'IN_PROGRESS') {
      updates.startTime = timestamp;
    } else if (newStatus === 'COMPLETED' || newStatus === 'CANCELLED') {
      updates.endTime = timestamp;
    }

    await updateDoc(docRef, updates);
    return { success: true };
  } catch (error) {
    return { success: false, error: parseFirebaseError(error, language) };
  }
}

/**
 * T047: Update queue item order (for drag-and-drop reordering)
 */
export async function updateQueueItemOrder(
  clinicId: string,
  itemId: string,
  newOrder: number,
  language: 'en' | 'ar' = 'en'
): Promise<FirestoreResult<void>> {
  try {
    const docRef = doc(db, getCollectionPath(clinicId, 'queue'), itemId);
    const timestamp = Timestamp.now();

    await updateDoc(docRef, {
      order: newOrder,
      updatedAt: timestamp,
    });

    return { success: true };
  } catch (error) {
    return { success: false, error: parseFirebaseError(error, language) };
  }
}

/**
 * T052: Update queue item priority
 */
export async function updateQueueItemPriority(
  clinicId: string,
  itemId: string,
  priority: PriorityLevel,
  language: 'en' | 'ar' = 'en'
): Promise<FirestoreResult<void>> {
  try {
    const docRef = doc(db, getCollectionPath(clinicId, 'queue'), itemId);
    const timestamp = Timestamp.now();

    await updateDoc(docRef, {
      priority,
      updatedAt: timestamp,
    });

    return { success: true };
  } catch (error) {
    return { success: false, error: parseFirebaseError(error, language) };
  }
}

/**
 * T047: Batch update queue order (for efficient reordering)
 * Used when drag-and-drop affects multiple items
 */
export async function batchUpdateQueueOrder(
  clinicId: string,
  orderUpdates: Array<{ id: string; order: number }>,
  language: 'en' | 'ar' = 'en'
): Promise<FirestoreResult<void>> {
  try {
    const batch = writeBatch(db);
    const timestamp = Timestamp.now();

    for (const update of orderUpdates) {
      const docRef = doc(db, getCollectionPath(clinicId, 'queue'), update.id);
      batch.update(docRef, {
        order: update.order,
        updatedAt: timestamp,
      });
    }

    await batch.commit();
    return { success: true };
  } catch (error) {
    return { success: false, error: parseFirebaseError(error, language) };
  }
}

/**
 * T045: Delete a queue item
 */
export async function deleteQueueItem(
  clinicId: string,
  itemId: string,
  language: 'en' | 'ar' = 'en'
): Promise<FirestoreResult<void>> {
  try {
    const docRef = doc(db, getCollectionPath(clinicId, 'queue'), itemId);
    await deleteDoc(docRef);
    return { success: true };
  } catch (error) {
    return { success: false, error: parseFirebaseError(error, language) };
  }
}

/**
 * T045: Update a queue item
 */
export async function updateQueueItem(
  clinicId: string,
  itemId: string,
  updates: Partial<QueueItem>,
  language: 'en' | 'ar' = 'en'
): Promise<FirestoreResult<void>> {
  try {
    const docRef = doc(db, getCollectionPath(clinicId, 'queue'), itemId);
    const timestamp = Timestamp.now();

    const firestoreUpdates: Record<string, any> = { updatedAt: timestamp };

    if (updates.patientName !== undefined) firestoreUpdates.patientName = updates.patientName;
    if (updates.patientPhone !== undefined) firestoreUpdates.patientPhone = updates.patientPhone;
    if (updates.doctorId !== undefined) firestoreUpdates.doctorId = updates.doctorId;
    if (updates.doctorName !== undefined) firestoreUpdates.doctorName = updates.doctorName;
    if (updates.status !== undefined) firestoreUpdates.status = updates.status;
    if (updates.priority !== undefined) firestoreUpdates.priority = updates.priority;
    if ((updates as any).order !== undefined) firestoreUpdates.order = (updates as any).order;
    if (updates.checkInTime !== undefined) firestoreUpdates.checkInTime = Timestamp.fromMillis(updates.checkInTime);
    if (updates.startTime !== undefined) firestoreUpdates.startTime = Timestamp.fromMillis(updates.startTime);
    if (updates.endTime !== undefined) firestoreUpdates.endTime = Timestamp.fromMillis(updates.endTime);

    await updateDoc(docRef, firestoreUpdates);
    return { success: true };
  } catch (error) {
    return { success: false, error: parseFirebaseError(error, language) };
  }
}

/**
 * T043: Validate queue item data before write
 */
export function validateQueueItem(item: Partial<QueueItem>): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (!item.patientName || item.patientName.trim().length === 0) {
    errors.push('Patient name is required');
  } else if (item.patientName.length > 100) {
    errors.push('Patient name must be 100 characters or less');
  }

  if (!item.doctorId) {
    errors.push('Doctor is required');
  }

  return { valid: errors.length === 0, errors };
}

/**
 * T046: Subscribe to queue collection with real-time updates
 * FR-006: Real-time listeners for queue collection
 */
export function subscribeToQueue(
  clinicId: string,
  callback: (items: (QueueItem & { order: number })[]) => void,
  onError?: (error: AppError) => void
): () => void {
  const collRef = collection(db, getCollectionPath(clinicId, 'queue'));
  const q = query(collRef, orderBy('status'), orderBy('order', 'asc'));

  return onSnapshot(
    q,
    (snapshot) => {
      const items: (QueueItem & { order: number })[] = [];
      snapshot.forEach((docSnap) => {
        const data = { id: docSnap.id, ...docSnap.data() } as FirestoreQueueItem;
        items.push(fromFirestoreQueueItem(data));
      });
      callback(items);
    },
    (error) => {
      if (onError) {
        onError(parseFirebaseError(error));
      }
    }
  );
}
