import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor, act } from '@testing-library/react';

// Mock the firestore module
vi.mock('../../services/firebase/firestore', () => ({
  getDocuments: vi.fn(),
  getDocument: vi.fn(),
  createDocument: vi.fn(),
  updateDocument: vi.fn(),
  deleteDocument: vi.fn(),
  subscribeToCollection: vi.fn(),
  subscribeToDocument: vi.fn(),
}));

// Mock firebase/firestore query helpers
vi.mock('firebase/firestore', () => ({
  orderBy: vi.fn((field) => ({ type: 'orderBy', field })),
  where: vi.fn((field, op, value) => ({ type: 'where', field, op, value })),
}));

// Import after mocking
import {
  getDocuments,
  getDocument,
  createDocument,
  updateDocument,
  deleteDocument,
  subscribeToCollection,
  subscribeToDocument,
} from '../../services/firebase/firestore';
import {
  useCollection,
  useDocument,
  useRealtimeCollection,
  useMutation,
} from '../../services/firebase/hooks';

describe('Firebase Hooks', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('useCollection', () => {
    it('should return empty array when no clinicId', async () => {
      const { result } = renderHook(() => useCollection(undefined, 'doctors'));

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      expect(result.current.data).toEqual([]);
      expect(getDocuments).not.toHaveBeenCalled();
    });

    it('should fetch documents when clinicId provided', async () => {
      const mockDocs = [{ id: '1', name: 'Dr. Smith' }];
      vi.mocked(getDocuments).mockResolvedValueOnce({ success: true, data: mockDocs });

      const { result } = renderHook(() => useCollection('clinic-1', 'doctors'));

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      expect(result.current.data).toEqual(mockDocs);
      expect(getDocuments).toHaveBeenCalledWith('clinic-1', 'doctors', []);
    });

    it('should handle fetch errors', async () => {
      const mockError = { code: 'permission-denied' as const, message: 'Access denied' };
      vi.mocked(getDocuments).mockResolvedValueOnce({ success: false, error: mockError });

      const { result } = renderHook(() => useCollection('clinic-1', 'doctors'));

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      expect(result.current.error).toEqual(mockError);
      expect(result.current.data).toEqual([]);
    });

    it('should clear data when clinicId becomes undefined', async () => {
      const mockDocs = [{ id: '1', name: 'Dr. Smith' }];
      vi.mocked(getDocuments).mockResolvedValueOnce({ success: true, data: mockDocs });

      const { result, rerender } = renderHook(
        ({ clinicId }) => useCollection(clinicId, 'doctors'),
        { initialProps: { clinicId: 'clinic-1' } }
      );

      await waitFor(() => {
        expect(result.current.data).toEqual(mockDocs);
      });

      // Logout scenario - clinicId becomes undefined
      rerender({ clinicId: undefined });

      await waitFor(() => {
        expect(result.current.data).toEqual([]);
      });
    });
  });

  describe('useDocument', () => {
    it('should return null when no clinicId', async () => {
      const { result } = renderHook(() => useDocument(undefined, 'doctors', 'doc-1'));

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      expect(result.current.data).toBeNull();
      expect(getDocument).not.toHaveBeenCalled();
    });

    it('should return null when no docId', async () => {
      const { result } = renderHook(() => useDocument('clinic-1', 'doctors', undefined));

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      expect(result.current.data).toBeNull();
    });

    it('should fetch document when both ids provided', async () => {
      const mockDoc = { id: 'doc-1', name: 'Dr. Smith' };
      vi.mocked(getDocument).mockResolvedValueOnce({ success: true, data: mockDoc });

      const { result } = renderHook(() => useDocument('clinic-1', 'doctors', 'doc-1'));

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      expect(result.current.data).toEqual(mockDoc);
    });
  });

  describe('useRealtimeCollection', () => {
    it('should clear data when no clinicId', async () => {
      const { result } = renderHook(() => useRealtimeCollection(undefined, 'queue'));

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });

      expect(result.current.data).toEqual([]);
      expect(subscribeToCollection).not.toHaveBeenCalled();
    });

    it('should subscribe when clinicId provided', async () => {
      const mockUnsubscribe = vi.fn();
      vi.mocked(subscribeToCollection).mockReturnValue(mockUnsubscribe);

      const { unmount } = renderHook(() => useRealtimeCollection('clinic-1', 'queue'));

      expect(subscribeToCollection).toHaveBeenCalledWith(
        'clinic-1',
        'queue',
        expect.any(Function),
        [],
        expect.any(Function)
      );

      unmount();
      expect(mockUnsubscribe).toHaveBeenCalled();
    });
  });

  describe('useMutation', () => {
    it('should return error when no clinicId for create', async () => {
      const { result } = renderHook(() => useMutation('', 'doctors'));

      let createResult;
      await act(async () => {
        createResult = await result.current.create({ name: 'Test' });
      });

      expect(createResult.success).toBe(false);
      expect(createResult.error?.message).toBe('No clinic ID');
    });

    it('should call createDocument with correct params', async () => {
      const mockResult = { success: true, data: { id: 'new-1', name: 'Test' } };
      vi.mocked(createDocument).mockResolvedValueOnce(mockResult);

      const { result } = renderHook(() => useMutation('clinic-1', 'doctors'));

      let createResult;
      await act(async () => {
        createResult = await result.current.create({ name: 'Test' });
      });

      expect(createDocument).toHaveBeenCalledWith('clinic-1', 'doctors', { name: 'Test' });
      expect(createResult.success).toBe(true);
    });

    it('should call updateDocument with correct params', async () => {
      const mockResult = { success: true };
      vi.mocked(updateDocument).mockResolvedValueOnce(mockResult);

      const { result } = renderHook(() => useMutation('clinic-1', 'doctors'));

      let updateResult;
      await act(async () => {
        updateResult = await result.current.update('doc-1', { name: 'Updated' });
      });

      expect(updateDocument).toHaveBeenCalledWith('clinic-1', 'doctors', 'doc-1', { name: 'Updated' });
      expect(updateResult.success).toBe(true);
    });

    it('should call deleteDocument with correct params', async () => {
      const mockResult = { success: true };
      vi.mocked(deleteDocument).mockResolvedValueOnce(mockResult);

      const { result } = renderHook(() => useMutation('clinic-1', 'doctors'));

      let removeResult;
      await act(async () => {
        removeResult = await result.current.remove('doc-1');
      });

      expect(deleteDocument).toHaveBeenCalledWith('clinic-1', 'doctors', 'doc-1');
      expect(removeResult.success).toBe(true);
    });

    it('should set error state on mutation failure', async () => {
      const mockError = { code: 'permission-denied' as const, message: 'Access denied' };
      vi.mocked(createDocument).mockResolvedValueOnce({ success: false, error: mockError });

      const { result } = renderHook(() => useMutation('clinic-1', 'doctors'));

      await act(async () => {
        await result.current.create({ name: 'Test' });
      });

      expect(result.current.error).toEqual(mockError);
    });
  });
});
