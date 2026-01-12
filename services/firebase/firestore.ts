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

    const documentData = {
      ...data,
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

    await updateDoc(docRef, {
      ...data,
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
export function subscribeToCollection<T>(
  clinicId: string,
  collectionName: string,
  callback: (data: T[]) => void,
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
      callback(documents);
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
