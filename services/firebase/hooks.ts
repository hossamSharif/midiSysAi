/**
 * Custom React Hooks for Firebase
 * T010: Create custom React hooks for Firebase operations
 * FR-006: Real-time listeners for queue collection
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import {
  getDocuments,
  getDocument,
  createDocument,
  updateDocument,
  deleteDocument,
  subscribeToCollection,
  subscribeToDocument,
  FirestoreResult,
} from './firestore';
import { QueryConstraint, orderBy, where } from 'firebase/firestore';
import { AppError } from './errors';

/**
 * Hook for fetching a collection of documents
 */
export function useCollection<T>(
  clinicId: string | undefined,
  collectionName: string,
  constraints: QueryConstraint[] = []
) {
  const [data, setData] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<AppError | null>(null);
  const constraintsRef = useRef(constraints);

  // Update ref when constraints change (shallow comparison)
  if (JSON.stringify(constraints) !== JSON.stringify(constraintsRef.current)) {
    constraintsRef.current = constraints;
  }

  const fetch = useCallback(async () => {
    if (!clinicId) {
      setData([]); // Clear data when no clinicId
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    const result = await getDocuments<T>(clinicId, collectionName, constraintsRef.current);

    if (result.success && result.data) {
      setData(result.data);
    } else if (result.error) {
      setError(result.error);
    }

    setLoading(false);
  }, [clinicId, collectionName]);

  useEffect(() => {
    fetch();
  }, [fetch]);

  // Clear data when clinicId changes (user logout/login)
  useEffect(() => {
    if (!clinicId) {
      setData([]);
      setError(null);
    }
  }, [clinicId]);

  return { data, loading, error, refetch: fetch };
}

/**
 * Hook for fetching a single document
 */
export function useDocument<T>(
  clinicId: string | undefined,
  collectionName: string,
  docId: string | undefined
) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<AppError | null>(null);

  const fetch = useCallback(async () => {
    if (!clinicId || !docId) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    const result = await getDocument<T>(clinicId, collectionName, docId);

    if (result.success && result.data) {
      setData(result.data);
    } else if (result.error) {
      setError(result.error);
    }

    setLoading(false);
  }, [clinicId, collectionName, docId]);

  useEffect(() => {
    fetch();
  }, [fetch]);

  return { data, loading, error, refetch: fetch };
}

/**
 * Hook for real-time collection subscription
 * FR-006: Real-time listeners for queue collection
 */
export function useRealtimeCollection<T>(
  clinicId: string | undefined,
  collectionName: string,
  constraints: QueryConstraint[] = []
) {
  const [data, setData] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<AppError | null>(null);

  useEffect(() => {
    if (!clinicId) {
      setData([]); // Clear data when no clinicId (logout)
      setError(null);
      setLoading(false);
      return;
    }

    setLoading(true);

    const unsubscribe = subscribeToCollection<T>(
      clinicId,
      collectionName,
      (documents) => {
        setData(documents);
        setLoading(false);
        setError(null);
      },
      constraints,
      (err) => {
        setError(err);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [clinicId, collectionName, JSON.stringify(constraints)]);

  return { data, loading, error };
}

/**
 * Hook for real-time document subscription
 */
export function useRealtimeDocument<T>(
  clinicId: string | undefined,
  collectionName: string,
  docId: string | undefined
) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<AppError | null>(null);

  useEffect(() => {
    if (!clinicId || !docId) {
      setData(null); // Clear data when no clinicId/docId (logout)
      setError(null);
      setLoading(false);
      return;
    }

    setLoading(true);

    const unsubscribe = subscribeToDocument<T>(
      clinicId,
      collectionName,
      docId,
      (document) => {
        setData(document);
        setLoading(false);
        setError(null);
      },
      (err) => {
        setError(err);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [clinicId, collectionName, docId]);

  return { data, loading, error };
}

/**
 * Hook for CRUD operations with loading/error state
 */
export function useMutation<T>(clinicId: string | undefined, collectionName: string) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<AppError | null>(null);

  const create = useCallback(
    async (data: Omit<T, 'id'>): Promise<FirestoreResult<T>> => {
      if (!clinicId) {
        return { success: false, error: { code: 'unknown', message: 'No clinic ID' } };
      }

      setLoading(true);
      setError(null);

      const result = await createDocument<T>(clinicId, collectionName, data);

      if (result.error) {
        setError(result.error);
      }

      setLoading(false);
      return result;
    },
    [clinicId, collectionName]
  );

  const update = useCallback(
    async (docId: string, data: Partial<T>): Promise<FirestoreResult<void>> => {
      if (!clinicId) {
        return { success: false, error: { code: 'unknown', message: 'No clinic ID' } };
      }

      setLoading(true);
      setError(null);

      const result = await updateDocument<T>(clinicId, collectionName, docId, data);

      if (result.error) {
        setError(result.error);
      }

      setLoading(false);
      return result;
    },
    [clinicId, collectionName]
  );

  const remove = useCallback(
    async (docId: string): Promise<FirestoreResult<void>> => {
      if (!clinicId) {
        return { success: false, error: { code: 'unknown', message: 'No clinic ID' } };
      }

      setLoading(true);
      setError(null);

      const result = await deleteDocument(clinicId, collectionName, docId);

      if (result.error) {
        setError(result.error);
      }

      setLoading(false);
      return result;
    },
    [clinicId, collectionName]
  );

  return { create, update, remove, loading, error };
}

/**
 * Re-export query helpers for use in components
 */
export { orderBy, where };
