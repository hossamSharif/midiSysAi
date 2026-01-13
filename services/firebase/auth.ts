import {
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  onAuthStateChanged,
  browserLocalPersistence,
  setPersistence,
  User as FirebaseUser,
  AuthError,
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from './config';

export interface AuthUser {
  uid: string;
  email: string | null;
  name?: string;
  clinicId?: string;
  role?: 'ADMIN' | 'RECEPTIONIST';
  active?: boolean;
}

export interface AuthResult {
  success: boolean;
  user?: AuthUser;
  error?: string;
}

/**
 * Lookup user data from Firestore and build AuthUser object
 * Extracted helper to avoid duplication between signIn and onAuthChange
 */
async function lookupUserFromFirestore(
  firebaseUser: { uid: string; email: string | null },
  clinicId: string,
  claimsRole?: string
): Promise<{ user: AuthUser; isActive: boolean }> {
  try {
    const userDocRef = doc(db, `clinics/${clinicId}/users`, firebaseUser.uid);
    const userDoc = await getDoc(userDocRef);

    if (userDoc.exists()) {
      const userData = userDoc.data();
      return {
        user: {
          uid: firebaseUser.uid,
          email: firebaseUser.email,
          name: userData.name as string | undefined,
          clinicId: clinicId,
          role: (userData.role || claimsRole) as 'ADMIN' | 'RECEPTIONIST' | undefined,
          active: userData.active as boolean | undefined,
        },
        isActive: userData.active !== false,
      };
    }

    // No Firestore doc found, return basic user with claims
    return {
      user: {
        uid: firebaseUser.uid,
        email: firebaseUser.email,
        clinicId: clinicId,
        role: claimsRole as 'ADMIN' | 'RECEPTIONIST' | undefined,
      },
      isActive: true, // Assume active if no doc exists
    };
  } catch (error) {
    // If Firestore lookup fails, return basic user with claims
    // This allows login to proceed even if user doc lookup fails
    console.warn('Failed to lookup user from Firestore:', error);
    return {
      user: {
        uid: firebaseUser.uid,
        email: firebaseUser.email,
        clinicId: clinicId,
        role: claimsRole as 'ADMIN' | 'RECEPTIONIST' | undefined,
      },
      isActive: true, // Allow access if we can't verify status
    };
  }
}

/**
 * Sign in with email and password
 * FR-001: System MUST authenticate users via Firebase Authentication
 * T023: Verify active status from Firestore after auth success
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
    const clinicId = claims.clinicId as string | undefined;

    // T023: Verify user is active in Firestore
    // AC5: System MUST deny login for users marked as inactive
    if (clinicId) {
      const { user, isActive } = await lookupUserFromFirestore(
        firebaseUser,
        clinicId,
        claims.role as string | undefined
      );

      if (!isActive) {
        // Sign out the user since they're inactive
        await firebaseSignOut(auth);
        return {
          success: false,
          error: 'This account has been disabled.',
        };
      }

      return { success: true, user };
    }

    // Fallback: return user with claims only (no clinicId)
    return {
      success: true,
      user: {
        uid: firebaseUser.uid,
        email: firebaseUser.email,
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
 * T023: Verify active status on session restore
 */
export function onAuthChange(callback: (user: AuthUser | null) => void): () => void {
  return onAuthStateChanged(auth, async (firebaseUser: FirebaseUser | null) => {
    if (firebaseUser) {
      try {
        // Get fresh token with claims (handles silent refresh)
        const tokenResult = await firebaseUser.getIdTokenResult();
        const claims = tokenResult.claims;
        const clinicId = claims.clinicId as string | undefined;

        // T023: Verify user is still active in Firestore on session restore
        if (clinicId) {
          const { user, isActive } = await lookupUserFromFirestore(
            firebaseUser,
            clinicId,
            claims.role as string | undefined
          );

          if (!isActive) {
            // User has been deactivated, sign them out
            await firebaseSignOut(auth);
            callback(null);
            return;
          }

          callback(user);
          return;
        }

        // Fallback: return user with claims only
        callback({
          uid: firebaseUser.uid,
          email: firebaseUser.email,
          clinicId: clinicId,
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
