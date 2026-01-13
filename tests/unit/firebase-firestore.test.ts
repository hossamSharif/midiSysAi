import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
} from 'firebase/firestore';

// Mock the config module
vi.mock('../../services/firebase/config', () => ({
  db: {},
}));

// Mock errors module
vi.mock('../../services/firebase/errors', () => ({
  parseFirebaseError: vi.fn((error, lang) => ({
    code: error?.code || 'unknown',
    message: lang === 'ar' ? 'خطأ' : 'Error',
  })),
}));

describe('Firestore Service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getCollectionPath', () => {
    it('should return tenant-prefixed path', async () => {
      const { getCollectionPath } = await import('../../services/firebase/firestore');
      const path = getCollectionPath('clinic-123', 'invoices');
      expect(path).toBe('clinics/clinic-123/invoices');
    });

    it('should handle different collection names', async () => {
      const { getCollectionPath } = await import('../../services/firebase/firestore');
      expect(getCollectionPath('clinic-1', 'doctors')).toBe('clinics/clinic-1/doctors');
      expect(getCollectionPath('clinic-1', 'queue')).toBe('clinics/clinic-1/queue');
      expect(getCollectionPath('clinic-1', 'expenses')).toBe('clinics/clinic-1/expenses');
    });
  });

  describe('getDocument', () => {
    it('should return document data when found', async () => {
      const mockGetDoc = vi.mocked(getDoc);
      mockGetDoc.mockResolvedValueOnce({
        exists: () => true,
        id: 'doc-1',
        data: () => ({ name: 'Test Doctor', specialization: 'Cardiology' }),
      } as any);

      const { getDocument } = await import('../../services/firebase/firestore');
      const result = await getDocument('clinic-1', 'doctors', 'doc-1');

      expect(result.success).toBe(true);
      expect(result.data).toEqual({
        id: 'doc-1',
        name: 'Test Doctor',
        specialization: 'Cardiology',
      });
    });

    it('should return error when document not found', async () => {
      const mockGetDoc = vi.mocked(getDoc);
      mockGetDoc.mockResolvedValueOnce({
        exists: () => false,
      } as any);

      const { getDocument } = await import('../../services/firebase/firestore');
      const result = await getDocument('clinic-1', 'doctors', 'nonexistent');

      expect(result.success).toBe(false);
      expect(result.error?.code).toBe('not-found');
    });

    it('should return Arabic error message when specified', async () => {
      const mockGetDoc = vi.mocked(getDoc);
      mockGetDoc.mockResolvedValueOnce({
        exists: () => false,
      } as any);

      const { getDocument } = await import('../../services/firebase/firestore');
      const result = await getDocument('clinic-1', 'doctors', 'nonexistent', 'ar');

      expect(result.success).toBe(false);
      expect(result.error?.message).toContain('غير موجودة');
    });

    it('should handle Firestore errors', async () => {
      const mockGetDoc = vi.mocked(getDoc);
      mockGetDoc.mockRejectedValueOnce({ code: 'permission-denied' });

      const { getDocument } = await import('../../services/firebase/firestore');
      const result = await getDocument('clinic-1', 'doctors', 'doc-1');

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });
  });

  describe('getDocuments', () => {
    it('should return all documents in collection', async () => {
      const mockGetDocs = vi.mocked(getDocs);
      const mockDocs = [
        { id: 'doc-1', data: () => ({ name: 'Doctor A' }) },
        { id: 'doc-2', data: () => ({ name: 'Doctor B' }) },
      ];
      mockGetDocs.mockResolvedValueOnce({
        forEach: (callback: (doc: typeof mockDocs[0]) => void) => mockDocs.forEach(callback),
      } as any);

      const { getDocuments } = await import('../../services/firebase/firestore');
      const result = await getDocuments('clinic-1', 'doctors');

      expect(result.success).toBe(true);
      expect(result.data).toHaveLength(2);
      expect(result.data?.[0]).toEqual({ id: 'doc-1', name: 'Doctor A' });
    });

    it('should return empty array when no documents', async () => {
      const mockGetDocs = vi.mocked(getDocs);
      mockGetDocs.mockResolvedValueOnce({
        forEach: () => {},
      } as any);

      const { getDocuments } = await import('../../services/firebase/firestore');
      const result = await getDocuments('clinic-1', 'doctors');

      expect(result.success).toBe(true);
      expect(result.data).toEqual([]);
    });
  });

  describe('updateDocument', () => {
    it('should update document successfully', async () => {
      const mockUpdateDoc = vi.mocked(updateDoc);
      mockUpdateDoc.mockResolvedValueOnce(undefined);

      const { updateDocument } = await import('../../services/firebase/firestore');
      const result = await updateDocument('clinic-1', 'doctors', 'doc-1', { name: 'Updated Name' });

      expect(result.success).toBe(true);
      expect(mockUpdateDoc).toHaveBeenCalled();
    });

    it('should handle update errors', async () => {
      const mockUpdateDoc = vi.mocked(updateDoc);
      mockUpdateDoc.mockRejectedValueOnce({ code: 'permission-denied' });

      const { updateDocument } = await import('../../services/firebase/firestore');
      const result = await updateDocument('clinic-1', 'doctors', 'doc-1', { name: 'Test' });

      expect(result.success).toBe(false);
    });

    it('should return Arabic error message when specified', async () => {
      const mockUpdateDoc = vi.mocked(updateDoc);
      mockUpdateDoc.mockRejectedValueOnce({ code: 'permission-denied' });

      const { updateDocument } = await import('../../services/firebase/firestore');
      const result = await updateDocument('clinic-1', 'doctors', 'doc-1', { name: 'Test' }, 'ar');

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });
  });

  describe('deleteDocument', () => {
    it('should delete document successfully', async () => {
      const mockDeleteDoc = vi.mocked(deleteDoc);
      mockDeleteDoc.mockResolvedValueOnce(undefined);

      const { deleteDocument } = await import('../../services/firebase/firestore');
      const result = await deleteDocument('clinic-1', 'invoices', 'inv-1');

      expect(result.success).toBe(true);
      expect(mockDeleteDoc).toHaveBeenCalled();
    });

    it('should handle delete errors', async () => {
      const mockDeleteDoc = vi.mocked(deleteDoc);
      mockDeleteDoc.mockRejectedValueOnce({ code: 'permission-denied' });

      const { deleteDocument } = await import('../../services/firebase/firestore');
      const result = await deleteDocument('clinic-1', 'invoices', 'inv-1');

      expect(result.success).toBe(false);
    });
  });

  describe('setDocument', () => {
    it('should set document with specific ID', async () => {
      const mockSetDoc = vi.mocked(setDoc);
      mockSetDoc.mockResolvedValueOnce(undefined);

      const { setDocument } = await import('../../services/firebase/firestore');
      const result = await setDocument('clinic-1', 'doctors', 'doc-1', { name: 'Dr. Smith' });

      expect(result.success).toBe(true);
      expect(mockSetDoc).toHaveBeenCalled();
    });

    it('should handle setDocument errors', async () => {
      const mockSetDoc = vi.mocked(setDoc);
      mockSetDoc.mockRejectedValueOnce({ code: 'permission-denied' });

      const { setDocument } = await import('../../services/firebase/firestore');
      const result = await setDocument('clinic-1', 'doctors', 'doc-1', { name: 'Test' });

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });
  });

  describe('subscribeToCollection', () => {
    it('should set up real-time listener', async () => {
      const mockOnSnapshot = vi.mocked(onSnapshot);
      const mockUnsubscribe = vi.fn();
      mockOnSnapshot.mockReturnValue(mockUnsubscribe);

      const { subscribeToCollection } = await import('../../services/firebase/firestore');
      const callback = vi.fn();
      const unsubscribe = subscribeToCollection('clinic-1', 'queue', callback);

      expect(mockOnSnapshot).toHaveBeenCalled();
      expect(typeof unsubscribe).toBe('function');
    });

    it('should return unsubscribe function', async () => {
      const mockOnSnapshot = vi.mocked(onSnapshot);
      const mockUnsubscribe = vi.fn();
      mockOnSnapshot.mockReturnValue(mockUnsubscribe);

      const { subscribeToCollection } = await import('../../services/firebase/firestore');
      const unsubscribe = subscribeToCollection('clinic-1', 'queue', vi.fn());

      expect(unsubscribe).toBe(mockUnsubscribe);
    });
  });
});
