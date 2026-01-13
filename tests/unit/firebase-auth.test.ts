import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  onAuthStateChanged,
  setPersistence,
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';

// Mock the config module
vi.mock('../../services/firebase/config', () => ({
  auth: {},
  db: {},
}));

describe('Firebase Auth Service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('signIn', () => {
    it('should call signInWithEmailAndPassword with correct params', async () => {
      const mockSignIn = vi.mocked(signInWithEmailAndPassword);
      const mockSetPersistence = vi.mocked(setPersistence);
      const mockDoc = vi.mocked(doc);
      const mockGetDoc = vi.mocked(getDoc);

      mockSetPersistence.mockResolvedValueOnce(undefined);
      mockSignIn.mockResolvedValueOnce({
        user: {
          uid: 'test-uid',
          email: 'test@example.com',
          getIdTokenResult: vi.fn().mockResolvedValue({
            claims: { clinicId: 'clinic-1', role: 'ADMIN' },
          }),
        },
      } as any);

      // T023: Mock Firestore user document lookup
      mockDoc.mockReturnValueOnce({} as any);
      mockGetDoc.mockResolvedValueOnce({
        exists: () => true,
        data: () => ({ name: 'Test User', role: 'ADMIN', active: true }),
      } as any);

      // Import after mocking
      const { signIn } = await import('../../services/firebase/auth');
      const result = await signIn('test@example.com', 'password123');

      expect(result.success).toBe(true);
      expect(result.user?.uid).toBe('test-uid');
      expect(result.user?.email).toBe('test@example.com');
      expect(result.user?.clinicId).toBe('clinic-1');
      expect(result.user?.role).toBe('ADMIN');
      expect(result.user?.name).toBe('Test User');
    });

    it('should return error on invalid credentials', async () => {
      const mockSignIn = vi.mocked(signInWithEmailAndPassword);
      const mockSetPersistence = vi.mocked(setPersistence);

      mockSetPersistence.mockResolvedValueOnce(undefined);
      mockSignIn.mockRejectedValueOnce({ code: 'auth/invalid-credential' });

      const { signIn } = await import('../../services/firebase/auth');
      const result = await signIn('test@example.com', 'wrongpassword');

      expect(result.success).toBe(false);
      expect(result.error).toBe('Invalid credentials. Please check your email and password.');
    });

    // T023: Test inactive user denial
    it('should deny login for inactive users', async () => {
      const mockSignIn = vi.mocked(signInWithEmailAndPassword);
      const mockSetPersistence = vi.mocked(setPersistence);
      const mockSignOut = vi.mocked(firebaseSignOut);
      const mockDoc = vi.mocked(doc);
      const mockGetDoc = vi.mocked(getDoc);

      mockSetPersistence.mockResolvedValueOnce(undefined);
      mockSignIn.mockResolvedValueOnce({
        user: {
          uid: 'test-uid',
          email: 'test@example.com',
          getIdTokenResult: vi.fn().mockResolvedValue({
            claims: { clinicId: 'clinic-1', role: 'RECEPTIONIST' },
          }),
        },
      } as any);
      mockSignOut.mockResolvedValueOnce(undefined);

      // Mock Firestore user document with active: false
      mockDoc.mockReturnValueOnce({} as any);
      mockGetDoc.mockResolvedValueOnce({
        exists: () => true,
        data: () => ({ name: 'Inactive User', role: 'RECEPTIONIST', active: false }),
      } as any);

      const { signIn } = await import('../../services/firebase/auth');
      const result = await signIn('test@example.com', 'password123');

      expect(result.success).toBe(false);
      expect(result.error).toBe('This account has been disabled.');
      expect(mockSignOut).toHaveBeenCalled();
    });

    it('should handle network errors', async () => {
      const mockSignIn = vi.mocked(signInWithEmailAndPassword);
      const mockSetPersistence = vi.mocked(setPersistence);

      mockSetPersistence.mockResolvedValueOnce(undefined);
      mockSignIn.mockRejectedValueOnce({ code: 'auth/network-request-failed' });

      const { signIn } = await import('../../services/firebase/auth');
      const result = await signIn('test@example.com', 'password');

      expect(result.success).toBe(false);
      expect(result.error).toBe('Network error. Please check your connection.');
    });

    // Edge case: user has no clinicId in claims (fallback path)
    it('should return user with claims only when no clinicId', async () => {
      const mockSignIn = vi.mocked(signInWithEmailAndPassword);
      const mockSetPersistence = vi.mocked(setPersistence);

      mockSetPersistence.mockResolvedValueOnce(undefined);
      mockSignIn.mockResolvedValueOnce({
        user: {
          uid: 'test-uid',
          email: 'test@example.com',
          getIdTokenResult: vi.fn().mockResolvedValue({
            claims: { role: 'ADMIN' }, // No clinicId
          }),
        },
      } as any);

      const { signIn } = await import('../../services/firebase/auth');
      const result = await signIn('test@example.com', 'password123');

      expect(result.success).toBe(true);
      expect(result.user?.uid).toBe('test-uid');
      expect(result.user?.email).toBe('test@example.com');
      expect(result.user?.clinicId).toBeUndefined();
      expect(result.user?.role).toBe('ADMIN');
    });
  });

  describe('signOut', () => {
    it('should call firebaseSignOut', async () => {
      const mockSignOut = vi.mocked(firebaseSignOut);
      mockSignOut.mockResolvedValueOnce(undefined);

      const { signOut } = await import('../../services/firebase/auth');
      await signOut();

      expect(mockSignOut).toHaveBeenCalled();
    });
  });

  describe('onAuthChange', () => {
    it('should subscribe to auth state changes', async () => {
      const mockOnAuthStateChanged = vi.mocked(onAuthStateChanged);
      const mockUnsubscribe = vi.fn();
      mockOnAuthStateChanged.mockReturnValue(mockUnsubscribe);

      const { onAuthChange } = await import('../../services/firebase/auth');
      const callback = vi.fn();
      const unsubscribe = onAuthChange(callback);

      expect(mockOnAuthStateChanged).toHaveBeenCalled();
      expect(typeof unsubscribe).toBe('function');
    });

    it('should return unsubscribe function', async () => {
      const mockOnAuthStateChanged = vi.mocked(onAuthStateChanged);
      const mockUnsubscribe = vi.fn();
      mockOnAuthStateChanged.mockReturnValue(mockUnsubscribe);

      const { onAuthChange } = await import('../../services/firebase/auth');
      const unsubscribe = onAuthChange(vi.fn());

      expect(unsubscribe).toBe(mockUnsubscribe);
    });
  });

  describe('error messages', () => {
    it('should return user-friendly message for disabled account', async () => {
      const mockSignIn = vi.mocked(signInWithEmailAndPassword);
      const mockSetPersistence = vi.mocked(setPersistence);

      mockSetPersistence.mockResolvedValueOnce(undefined);
      mockSignIn.mockRejectedValueOnce({ code: 'auth/user-disabled' });

      const { signIn } = await import('../../services/firebase/auth');
      const result = await signIn('test@example.com', 'password');

      expect(result.error).toBe('This account has been disabled.');
    });

    it('should return user-friendly message for too many requests', async () => {
      const mockSignIn = vi.mocked(signInWithEmailAndPassword);
      const mockSetPersistence = vi.mocked(setPersistence);

      mockSetPersistence.mockResolvedValueOnce(undefined);
      mockSignIn.mockRejectedValueOnce({ code: 'auth/too-many-requests' });

      const { signIn } = await import('../../services/firebase/auth');
      const result = await signIn('test@example.com', 'password');

      expect(result.error).toBe('Too many failed attempts. Please try again later.');
    });

    it('should return generic message for unknown errors', async () => {
      const mockSignIn = vi.mocked(signInWithEmailAndPassword);
      const mockSetPersistence = vi.mocked(setPersistence);

      mockSetPersistence.mockResolvedValueOnce(undefined);
      mockSignIn.mockRejectedValueOnce({ code: 'auth/unknown-error' });

      const { signIn } = await import('../../services/firebase/auth');
      const result = await signIn('test@example.com', 'password');

      expect(result.error).toBe('Authentication failed. Please try again.');
    });
  });

  describe('getAuthErrorMessageArabic', () => {
    it('should return Arabic message for invalid email', async () => {
      const { getAuthErrorMessageArabic } = await import('../../services/firebase/auth');
      const message = getAuthErrorMessageArabic('auth/invalid-email');
      expect(message).toBe('صيغة البريد الإلكتروني غير صالحة.');
    });

    it('should return Arabic message for disabled account', async () => {
      const { getAuthErrorMessageArabic } = await import('../../services/firebase/auth');
      const message = getAuthErrorMessageArabic('auth/user-disabled');
      expect(message).toBe('تم تعطيل هذا الحساب.');
    });

    it('should return Arabic message for invalid credentials', async () => {
      const { getAuthErrorMessageArabic } = await import('../../services/firebase/auth');
      const message = getAuthErrorMessageArabic('auth/invalid-credential');
      expect(message).toBe('بيانات الاعتماد غير صالحة. يرجى التحقق من البريد الإلكتروني وكلمة المرور.');
    });

    it('should return Arabic message for network error', async () => {
      const { getAuthErrorMessageArabic } = await import('../../services/firebase/auth');
      const message = getAuthErrorMessageArabic('auth/network-request-failed');
      expect(message).toBe('خطأ في الشبكة. يرجى التحقق من الاتصال.');
    });

    it('should return generic Arabic message for unknown errors', async () => {
      const { getAuthErrorMessageArabic } = await import('../../services/firebase/auth');
      const message = getAuthErrorMessageArabic('auth/unknown-error');
      expect(message).toBe('فشل المصادقة. يرجى المحاولة مرة أخرى.');
    });
  });
});
