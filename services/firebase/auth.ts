import {
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  onAuthStateChanged,
  browserLocalPersistence,
  setPersistence,
  User as FirebaseUser,
  AuthError,
} from 'firebase/auth';
import { auth } from './config';

export interface AuthUser {
  uid: string;
  email: string | null;
  clinicId?: string;
  role?: 'ADMIN' | 'RECEPTIONIST';
}

export interface AuthResult {
  success: boolean;
  user?: AuthUser;
  error?: string;
}

/**
 * Sign in with email and password
 * FR-001: System MUST authenticate users via Firebase Authentication
 */
export async function signIn(email: string, password: string): Promise<AuthResult> {
  try {
    // FR-002: Persist sessions across browser restarts
    await setPersistence(auth, browserLocalPersistence);

    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    const firebaseUser = userCredential.user;

    // Get custom claims for clinicId and role
    const tokenResult = await firebaseUser.getIdTokenResult();
    const claims = tokenResult.claims;

    return {
      success: true,
      user: {
        uid: firebaseUser.uid,
        email: firebaseUser.email,
        clinicId: claims.clinicId as string | undefined,
        role: claims.role as 'ADMIN' | 'RECEPTIONIST' | undefined,
      },
    };
  } catch (error) {
    const authError = error as AuthError;
    return {
      success: false,
      error: getAuthErrorMessage(authError.code),
    };
  }
}

/**
 * Sign out the current user
 */
export async function signOut(): Promise<void> {
  await firebaseSignOut(auth);
}

/**
 * Subscribe to auth state changes
 * FR-002: Automatically restore sessions on app reload
 * FR-002a: Silent token refresh without user interruption
 */
export function onAuthChange(callback: (user: AuthUser | null) => void): () => void {
  return onAuthStateChanged(auth, async (firebaseUser: FirebaseUser | null) => {
    if (firebaseUser) {
      try {
        // Get fresh token with claims (handles silent refresh)
        const tokenResult = await firebaseUser.getIdTokenResult();
        const claims = tokenResult.claims;

        callback({
          uid: firebaseUser.uid,
          email: firebaseUser.email,
          clinicId: claims.clinicId as string | undefined,
          role: claims.role as 'ADMIN' | 'RECEPTIONIST' | undefined,
        });
      } catch (error) {
        // If token fetch fails, still provide basic user info
        // This prevents auth state from being stuck in loading
        console.warn('Failed to get token claims:', error);
        callback({
          uid: firebaseUser.uid,
          email: firebaseUser.email,
        });
      }
    } else {
      callback(null);
    }
  });
}

/**
 * Get current authenticated user
 */
export function getCurrentUser(): FirebaseUser | null {
  return auth.currentUser;
}

/**
 * Get user-friendly error messages for auth errors
 * FR-014: Provide error handling with user-friendly messages
 */
function getAuthErrorMessage(errorCode: string): string {
  const errorMessages: Record<string, string> = {
    'auth/invalid-email': 'Invalid email address format.',
    'auth/user-disabled': 'This account has been disabled.',
    'auth/user-not-found': 'No account found with this email.',
    'auth/wrong-password': 'Incorrect password.',
    'auth/invalid-credential': 'Invalid credentials. Please check your email and password.',
    'auth/too-many-requests': 'Too many failed attempts. Please try again later.',
    'auth/network-request-failed': 'Network error. Please check your connection.',
  };

  return errorMessages[errorCode] || 'Authentication failed. Please try again.';
}

/**
 * Get Arabic error messages
 */
export function getAuthErrorMessageArabic(errorCode: string): string {
  const errorMessages: Record<string, string> = {
    'auth/invalid-email': 'صيغة البريد الإلكتروني غير صالحة.',
    'auth/user-disabled': 'تم تعطيل هذا الحساب.',
    'auth/user-not-found': 'لا يوجد حساب بهذا البريد الإلكتروني.',
    'auth/wrong-password': 'كلمة المرور غير صحيحة.',
    'auth/invalid-credential': 'بيانات الاعتماد غير صالحة. يرجى التحقق من البريد الإلكتروني وكلمة المرور.',
    'auth/too-many-requests': 'محاولات فاشلة كثيرة جداً. يرجى المحاولة لاحقاً.',
    'auth/network-request-failed': 'خطأ في الشبكة. يرجى التحقق من الاتصال.',
  };

  return errorMessages[errorCode] || 'فشل المصادقة. يرجى المحاولة مرة أخرى.';
}
