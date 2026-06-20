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
  subscribeToClinicDocument,
  subscribeToQueue,
  updateClinicSettings as updateClinicSettingsFn,
  updateClinicBalances as updateClinicBalancesFn,
  updateExpenseCategories as updateExpenseCategoriesFn,
  createQueueItem as createQueueItemFn,
  updateQueueItemStatus as updateQueueItemStatusFn,
  updateQueueItemOrder as updateQueueItemOrderFn,
  updateQueueItemPriority as updateQueueItemPriorityFn,
  batchUpdateQueueOrder as batchUpdateQueueOrderFn,
  deleteQueueItem as deleteQueueItemFn,
  FirestoreResult,
  ClinicDocument,
  type SnapshotMetadata,
} from './firestore';
import { QueryConstraint, orderBy, where } from 'firebase/firestore';
import { AppError } from './errors';
import type { QueueItem, QueueStatus, PriorityLevel } from '../../types';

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
 * Exposes snapshot metadata for offline/sync awareness
 */
export function useRealtimeCollection<T>(
  clinicId: string | undefined,
  collectionName: string,
  constraints: QueryConstraint[] = []
) {
  const [data, setData] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<AppError | null>(null);
  const [metadata, setMetadata] = useState<SnapshotMetadata>({ fromCache: false, hasPendingWrites: false });

  useEffect(() => {
    if (!clinicId) {
      setData([]); // Clear data when no clinicId (logout)
      setError(null);
      setLoading(false);
      setMetadata({ fromCache: false, hasPendingWrites: false });
      return;
    }

    setLoading(true);

    const unsubscribe = subscribeToCollection<T>(
      clinicId,
      collectionName,
      (documents, snapshotMetadata) => {
        setData(documents);
        setMetadata(snapshotMetadata);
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

  return { data, loading, error, fromCache: metadata.fromCache, hasPendingWrites: metadata.hasPendingWrites };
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
 * T033: Hook for loading and managing clinic document (settings, balances, categories)
 * Provides real-time subscription to the clinic document
 */
export function useClinicData(clinicId: string | undefined) {
  const [data, setData] = useState<ClinicDocument | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<AppError | null>(null);

  // Subscribe to clinic document in real-time
  useEffect(() => {
    if (!clinicId) {
      setData(null);
      setError(null);
      setLoading(false);
      return;
    }

    setLoading(true);

    const unsubscribe = subscribeToClinicDocument(
      clinicId,
      (clinicData) => {
        setData(clinicData);
        setLoading(false);
        setError(null);
      },
      (err) => {
        setError(err);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [clinicId]);

  // Update settings (language, currency, profile, logo, etc.)
  const updateSettings = useCallback(
    async (settings: Partial<{ language: 'en' | 'ar'; currency: string; currencySymbol: string; clinicName: string; clinicPhone: string; clinicAddress: string; clinicEmail: string; logoUrl: string }>): Promise<boolean> => {
      if (!clinicId) return false;
      const result = await updateClinicSettingsFn(clinicId, settings);
      if (result.error) {
        setError(result.error);
      }
      return result.success;
    },
    [clinicId]
  );

  // Update balances
  const updateBalances = useCallback(
    async (balanceCash: number, balanceBank: number): Promise<boolean> => {
      if (!clinicId) return false;
      const result = await updateClinicBalancesFn(clinicId, balanceCash, balanceBank);
      if (result.error) {
        setError(result.error);
      }
      return result.success;
    },
    [clinicId]
  );

  // Update expense categories
  const updateCategories = useCallback(
    async (categories: string[]): Promise<boolean> => {
      if (!clinicId) return false;
      const result = await updateExpenseCategoriesFn(clinicId, categories);
      if (result.error) {
        setError(result.error);
      }
      return result.success;
    },
    [clinicId]
  );

  return {
    // Data
    clinicDocument: data,
    settings: data ? {
      language: data.language,
      currency: data.currency,
      currencySymbol: data.currencySymbol,
      clinicName: data.clinicName,
      clinicPhone: data.clinicPhone,
      clinicAddress: data.clinicAddress,
      clinicEmail: data.clinicEmail,
      logoUrl: data.logoUrl,
    } : null,
    balanceCash: data?.balanceCash ?? 0,
    balanceBank: data?.balanceBank ?? 0,
    expenseCategories: data?.expenseCategories ?? [],
    // State
    loading,
    error,
    // Mutations
    updateSettings,
    updateBalances,
    updateCategories,
  };
}

/**
 * T046: Hook for real-time queue subscription with CRUD operations
 * FR-006: Real-time listeners for queue collection
 * T048: Optimistic UI updates
 * T051: Debounced reordering
 * T053: Cleanup on unmount
 */
export function useQueueListener(clinicId: string | undefined) {
  const [queue, setQueue] = useState<(QueueItem & { order: number })[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<AppError | null>(null);
  const [pendingOperations, setPendingOperations] = useState<Set<string>>(new Set());

  // Debounce timer ref for batch order updates
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const pendingOrderUpdatesRef = useRef<Array<{ id: string; order: number }>>([]);

  // T053: Subscribe to queue with cleanup
  useEffect(() => {
    if (!clinicId) {
      setQueue([]);
      setError(null);
      setLoading(false);
      return;
    }

    setLoading(true);

    const unsubscribe = subscribeToQueue(
      clinicId,
      (items) => {
        setQueue(items);
        setLoading(false);
        setError(null);
      },
      (err) => {
        setError(err);
        setLoading(false);
      }
    );

    // T053: Cleanup function
    return () => {
      unsubscribe();
      // Clear any pending debounce timers
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [clinicId]);

  // T048: Add queue item with optimistic update
  const addQueueItem = useCallback(
    async (item: Omit<QueueItem, 'id'>): Promise<boolean> => {
      if (!clinicId) return false;

      // Optimistic: Add temp item to queue
      const tempId = `temp-${Date.now()}`;
      const optimisticItem: QueueItem & { order: number } = {
        ...item,
        id: tempId,
        order: queue.length + 1,
      };

      setQueue((prev) => [...prev, optimisticItem]);
      setPendingOperations((prev) => new Set(prev).add(tempId));

      try {
        const result = await createQueueItemFn(clinicId, item);
        setPendingOperations((prev) => {
          const next = new Set(prev);
          next.delete(tempId);
          return next;
        });

        if (!result.success) {
          // Rollback on failure
          setQueue((prev) => prev.filter((q) => q.id !== tempId));
          if (result.error) setError(result.error);
          return false;
        }

        // Real-time listener will update with actual item
        return true;
      } catch {
        // Rollback on error
        setQueue((prev) => prev.filter((q) => q.id !== tempId));
        setPendingOperations((prev) => {
          const next = new Set(prev);
          next.delete(tempId);
          return next;
        });
        return false;
      }
    },
    [clinicId, queue.length]
  );

  // T049: Update queue item status with optimistic update
  const updateStatus = useCallback(
    async (itemId: string, newStatus: QueueStatus): Promise<boolean> => {
      if (!clinicId) return false;

      // Store original state for rollback
      const originalQueue = [...queue];
      const now = Date.now();

      // Optimistic update
      setQueue((prev) =>
        prev.map((item) => {
          if (item.id === itemId) {
            const updates: Partial<QueueItem> = { status: newStatus };
            if (newStatus === 'IN_PROGRESS') updates.startTime = now;
            if (newStatus === 'COMPLETED' || newStatus === 'CANCELLED') updates.endTime = now;
            return { ...item, ...updates };
          }
          return item;
        })
      );
      setPendingOperations((prev) => new Set(prev).add(itemId));

      try {
        const result = await updateQueueItemStatusFn(clinicId, itemId, newStatus);
        setPendingOperations((prev) => {
          const next = new Set(prev);
          next.delete(itemId);
          return next;
        });

        if (!result.success) {
          // Rollback on failure
          setQueue(originalQueue);
          if (result.error) setError(result.error);
          return false;
        }

        return true;
      } catch {
        // Rollback on error
        setQueue(originalQueue);
        setPendingOperations((prev) => {
          const next = new Set(prev);
          next.delete(itemId);
          return next;
        });
        return false;
      }
    },
    [clinicId, queue]
  );

  // T052: Update queue item priority with immediate sync
  const updatePriority = useCallback(
    async (itemId: string, priority: PriorityLevel): Promise<boolean> => {
      if (!clinicId) return false;

      // Store original state for rollback
      const originalQueue = [...queue];

      // Optimistic update
      setQueue((prev) =>
        prev.map((item) =>
          item.id === itemId ? { ...item, priority } : item
        )
      );
      setPendingOperations((prev) => new Set(prev).add(itemId));

      try {
        const result = await updateQueueItemPriorityFn(clinicId, itemId, priority);
        setPendingOperations((prev) => {
          const next = new Set(prev);
          next.delete(itemId);
          return next;
        });

        if (!result.success) {
          setQueue(originalQueue);
          if (result.error) setError(result.error);
          return false;
        }

        return true;
      } catch {
        setQueue(originalQueue);
        setPendingOperations((prev) => {
          const next = new Set(prev);
          next.delete(itemId);
          return next;
        });
        return false;
      }
    },
    [clinicId, queue]
  );

  // T051: Reorder queue items with debounced Firestore writes
  const reorderQueue = useCallback(
    (sourceIndex: number, targetIndex: number): void => {
      if (!clinicId || sourceIndex === targetIndex) return;

      // Get only WAITING items for reordering
      const waitingItems = queue.filter((q) => q.status === 'WAITING');
      const otherItems = queue.filter((q) => q.status !== 'WAITING');

      if (sourceIndex >= waitingItems.length || targetIndex >= waitingItems.length) return;

      // Optimistic reorder
      const newWaiting = [...waitingItems];
      const [movedItem] = newWaiting.splice(sourceIndex, 1);
      newWaiting.splice(targetIndex, 0, movedItem);

      // Update order values
      const updatedWaiting = newWaiting.map((item, index) => ({
        ...item,
        order: index + 1,
      }));

      setQueue([...updatedWaiting, ...otherItems]);

      // Collect order updates
      const orderUpdates = updatedWaiting.map((item) => ({
        id: item.id,
        order: item.order,
      }));

      // Add to pending updates
      pendingOrderUpdatesRef.current = orderUpdates;

      // Clear existing debounce timer
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }

      // T051: Debounced write to Firestore (300ms delay)
      debounceTimerRef.current = setTimeout(async () => {
        const updates = pendingOrderUpdatesRef.current;
        if (updates.length > 0 && clinicId) {
          try {
            await batchUpdateQueueOrderFn(clinicId, updates);
            pendingOrderUpdatesRef.current = [];
          } catch {
            // Real-time listener will restore correct order on failure
          }
        }
      }, 300);
    },
    [clinicId, queue]
  );

  // Delete queue item
  const removeQueueItem = useCallback(
    async (itemId: string): Promise<boolean> => {
      if (!clinicId) return false;

      // Store original state for rollback
      const originalQueue = [...queue];

      // Optimistic delete
      setQueue((prev) => prev.filter((q) => q.id !== itemId));
      setPendingOperations((prev) => new Set(prev).add(itemId));

      try {
        const result = await deleteQueueItemFn(clinicId, itemId);
        setPendingOperations((prev) => {
          const next = new Set(prev);
          next.delete(itemId);
          return next;
        });

        if (!result.success) {
          setQueue(originalQueue);
          if (result.error) setError(result.error);
          return false;
        }

        return true;
      } catch {
        setQueue(originalQueue);
        setPendingOperations((prev) => {
          const next = new Set(prev);
          next.delete(itemId);
          return next;
        });
        return false;
      }
    },
    [clinicId, queue]
  );

  // Derived data
  const waitingQueue = queue.filter((q) => q.status === 'WAITING').sort((a, b) => a.order - b.order);
  const inProgressQueue = queue.filter((q) => q.status === 'IN_PROGRESS');
  const completedQueue = queue.filter((q) => q.status === 'COMPLETED' || q.status === 'CANCELLED');

  return {
    // Data
    queue,
    waitingQueue,
    inProgressQueue,
    completedQueue,

    // State
    loading,
    error,
    isPending: (id: string) => pendingOperations.has(id),

    // Mutations
    addQueueItem,
    updateStatus,
    updatePriority,
    reorderQueue,
    removeQueueItem,
  };
}

/**
 * Re-export query helpers for use in components
 */
export { orderBy, where };
