import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  onAuthStateChanged,
  setPersistence,
} from 'firebase/auth';

// Mock the config module
vi.mock('../../services/firebase/config', () => ({
  auth: {},
}));

describe('Firebase Auth Service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('signIn', () => {
    it('should call signInWithEmailAndPassword with correct params', async () => {
      const mockSignIn = vi.mocked(signInWithEmailAndPassword);
      const mockSetPersistence = vi.mocked(setPersistence);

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

      // Import after mocking
      const { signIn } = await import('../../services/firebase/auth');
      const result = await signIn('test@example.com', 'password123');

      expect(result.success).toBe(true);
      expect(result.user?.uid).toBe('test-uid');
      expect(result.user?.email).toBe('test@example.com');
      expect(result.user?.clinicId).toBe('clinic-1');
      expect(result.user?.role).toBe('ADMIN');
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
