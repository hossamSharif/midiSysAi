/**
 * Unit tests for Firebase Error Handling Utilities
 * T013: Error handling utilities with user-friendly messages
 */

import { describe, it, expect } from 'vitest';
import {
  getErrorMessage,
  parseFirebaseError,
  isNetworkError,
  isPermissionError,
  AppError,
} from '../../services/firebase/errors';

describe('Firebase Error Utilities', () => {
  describe('getErrorMessage', () => {
    it('should return English message by default', () => {
      const message = getErrorMessage('auth/invalid-email');
      expect(message).toBe('Invalid email address format.');
    });

    it('should return Arabic message when specified', () => {
      const message = getErrorMessage('auth/invalid-email', 'ar');
      expect(message).toBe('صيغة البريد الإلكتروني غير صالحة.');
    });

    it('should return unknown error message for unrecognized codes', () => {
      const message = getErrorMessage('some-unknown-code');
      expect(message).toBe('An unexpected error occurred. Please try again.');
    });

    it('should return Arabic unknown error message', () => {
      const message = getErrorMessage('some-unknown-code', 'ar');
      expect(message).toBe('حدث خطأ غير متوقع. يرجى المحاولة مرة أخرى.');
    });

    it('should handle all auth error codes', () => {
      const authCodes = [
        'auth/invalid-email',
        'auth/user-disabled',
        'auth/user-not-found',
        'auth/wrong-password',
        'auth/invalid-credential',
        'auth/too-many-requests',
        'auth/network-request-failed',
        'auth/email-already-in-use',
        'auth/weak-password',
      ];

      authCodes.forEach((code) => {
        const enMessage = getErrorMessage(code, 'en');
        const arMessage = getErrorMessage(code, 'ar');
        expect(enMessage).toBeTruthy();
        expect(arMessage).toBeTruthy();
        expect(enMessage).not.toBe(arMessage);
      });
    });

    it('should handle all Firestore error codes', () => {
      const firestoreCodes = [
        'permission-denied',
        'not-found',
        'already-exists',
        'resource-exhausted',
        'unavailable',
        'cancelled',
        'data-loss',
      ];

      firestoreCodes.forEach((code) => {
        const enMessage = getErrorMessage(code, 'en');
        const arMessage = getErrorMessage(code, 'ar');
        expect(enMessage).toBeTruthy();
        expect(arMessage).toBeTruthy();
      });
    });

    it('should handle app-specific error codes', () => {
      const appCodes = [
        'user/inactive',
        'user/no-clinic',
        'clinic/not-found',
        'network/offline',
      ];

      appCodes.forEach((code) => {
        const enMessage = getErrorMessage(code, 'en');
        const arMessage = getErrorMessage(code, 'ar');
        expect(enMessage).toBeTruthy();
        expect(arMessage).toBeTruthy();
      });
    });
  });

  describe('parseFirebaseError', () => {
    it('should parse error object with code property', () => {
      const firebaseError = { code: 'auth/invalid-email', message: 'Original message' };
      const result = parseFirebaseError(firebaseError);

      expect(result.code).toBe('auth/invalid-email');
      expect(result.message).toBe('Invalid email address format.');
      expect(result.originalError).toBe(firebaseError);
    });

    it('should parse error with Arabic language', () => {
      const firebaseError = { code: 'permission-denied' };
      const result = parseFirebaseError(firebaseError, 'ar');

      expect(result.code).toBe('permission-denied');
      expect(result.message).toBe('ليس لديك صلاحية لتنفيذ هذا الإجراء.');
    });

    it('should return unknown error for null', () => {
      const result = parseFirebaseError(null);

      expect(result.code).toBe('unknown');
      expect(result.message).toBe('An unexpected error occurred. Please try again.');
    });

    it('should return unknown error for undefined', () => {
      const result = parseFirebaseError(undefined);

      expect(result.code).toBe('unknown');
    });

    it('should return unknown error for string error', () => {
      const result = parseFirebaseError('Some error string');

      expect(result.code).toBe('unknown');
      expect(result.originalError).toBe('Some error string');
    });

    it('should return unknown error for error without code', () => {
      const result = parseFirebaseError({ message: 'No code here' });

      expect(result.code).toBe('unknown');
    });

    it('should preserve original error in result', () => {
      const originalError = { code: 'auth/user-not-found', stack: 'stack trace' };
      const result = parseFirebaseError(originalError);

      expect(result.originalError).toBe(originalError);
    });
  });

  describe('isNetworkError', () => {
    it('should return true for auth/network-request-failed', () => {
      expect(isNetworkError({ code: 'auth/network-request-failed' })).toBe(true);
    });

    it('should return true for unavailable', () => {
      expect(isNetworkError({ code: 'unavailable' })).toBe(true);
    });

    it('should return false for other error codes', () => {
      expect(isNetworkError({ code: 'permission-denied' })).toBe(false);
      expect(isNetworkError({ code: 'auth/invalid-email' })).toBe(false);
      expect(isNetworkError({ code: 'not-found' })).toBe(false);
    });

    it('should return false for null', () => {
      expect(isNetworkError(null)).toBe(false);
    });

    it('should return false for undefined', () => {
      expect(isNetworkError(undefined)).toBe(false);
    });

    it('should return false for object without code', () => {
      expect(isNetworkError({ message: 'no code' })).toBe(false);
    });

    it('should return false for non-object', () => {
      expect(isNetworkError('string error')).toBe(false);
      expect(isNetworkError(123)).toBe(false);
    });
  });

  describe('isPermissionError', () => {
    it('should return true for permission-denied', () => {
      expect(isPermissionError({ code: 'permission-denied' })).toBe(true);
    });

    it('should return false for other error codes', () => {
      expect(isPermissionError({ code: 'not-found' })).toBe(false);
      expect(isPermissionError({ code: 'auth/user-not-found' })).toBe(false);
      expect(isPermissionError({ code: 'unavailable' })).toBe(false);
    });

    it('should return false for null', () => {
      expect(isPermissionError(null)).toBe(false);
    });

    it('should return false for undefined', () => {
      expect(isPermissionError(undefined)).toBe(false);
    });

    it('should return false for object without code', () => {
      expect(isPermissionError({ message: 'no code' })).toBe(false);
    });
  });
});
