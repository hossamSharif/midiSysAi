import {
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  onAuthStateChanged,
  browserLocalPersistence,
  setPersistence,
  updatePassword,
  reauthenticateWithCredential,
  EmailAuthProvider,
  User as FirebaseUser,
  AuthError,
} from 'firebase/auth';
import { doc, getDoc, collection, addDoc, Timestamp } from 'firebase/firestore';
import { auth, db } from './config';

// T075: Authentication event types for logging
export type AuthEventType = 'LOGIN_SUCCESS' | 'LOGIN_FAILED' | 'LOGOUT' | 'SESSION_RESTORED' | 'INACTIVE_USER_DENIED';

export interface AuthEvent {
  type: AuthEventType;
  email: string | null;
  userId?: string;
  clinicId?: string;
  timestamp: Timestamp;
  metadata?: {
    errorCode?: string;
    userAgent?: string;
    ipAddress?: string;
  };
}

/**
 * T075: Log authentication events to Firestore
 * FR-012: System SHOULD log authentication events for security auditing
 */
async function logAuthEvent(event: Omit<AuthEvent, 'timestamp'>): Promise<void> {
  try {
    // Log to auth_logs collection at root level (not tenant-scoped for security)
    const authLogsRef = collection(db, 'auth_logs');
    await addDoc(authLogsRef, {
      ...event,
      timestamp: Timestamp.now(),
      metadata: {
        ...event.metadata,
        userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'unknown',
      },
    });
  } catch (error) {
    // Don't let logging failures affect authentication
    console.warn('Failed to log auth event:', error);
  }
}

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
    let clinicId = claims.clinicId as string | undefined;

    // TEMP: Demo user fallback - if no clinicId in claims, use demo clinic
    if (!clinicId && firebaseUser.email === 'hossamsharif1990@gmail.com') {
      clinicId = 'clinic-demo';
    }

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
        // T075: Log inactive user denial
        await logAuthEvent({
          type: 'INACTIVE_USER_DENIED',
          email: email,
          userId: firebaseUser.uid,
          clinicId: clinicId,
        });
        return {
          success: false,
          error: 'This account has been disabled.',
        };
      }

      // T075: Log successful login
      await logAuthEvent({
        type: 'LOGIN_SUCCESS',
        email: email,
        userId: firebaseUser.uid,
        clinicId: clinicId,
      });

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
    // T075: Log failed login attempt
    await logAuthEvent({
      type: 'LOGIN_FAILED',
      email: email,
      metadata: {
        errorCode: authError.code,
      },
    });
    return {
      success: false,
      error: getAuthErrorMessage(authError.code),
    };
  }
}

/**
 * Sign out the current user
 * T075: Log logout events
 */
export async function signOut(): Promise<void> {
  const currentUser = auth.currentUser;
  // T075: Log logout before signing out
  if (currentUser) {
    await logAuthEvent({
      type: 'LOGOUT',
      email: currentUser.email,
      userId: currentUser.uid,
    });
  }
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
        let clinicId = claims.clinicId as string | undefined;

        // TEMP: Demo user fallback - if no clinicId in claims, use demo clinic
        if (!clinicId && firebaseUser.email === 'hossamsharif1990@gmail.com') {
          clinicId = 'clinic-demo';
        }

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
        // FR-011: Offline-resilient session restore
        // If getIdTokenResult fails (e.g. offline), try to extract claims from cached token
        console.warn('Failed to get token claims, attempting cached token fallback:', error);
        try {
          const cachedToken = await firebaseUser.getIdToken(false);
          const payload = JSON.parse(atob(cachedToken.split('.')[1]));
          let clinicId = payload.clinicId as string | undefined;
          const role = payload.role as 'ADMIN' | 'RECEPTIONIST' | undefined;

          // TEMP: Demo user fallback
          if (!clinicId && firebaseUser.email === 'hossamsharif1990@gmail.com') {
            clinicId = 'clinic-demo';
          }

          callback({
            uid: firebaseUser.uid,
            email: firebaseUser.email,
            clinicId,
            role,
          });
        } catch {
          // Complete fallback: return basic user info so the app doesn't get stuck
          callback({
            uid: firebaseUser.uid,
            email: firebaseUser.email,
          });
        }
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
 * Change the current user's password
 * Requires re-authentication with current password first
 */
export async function changePassword(
  currentPassword: string,
  newPassword: string
): Promise<AuthResult> {
  try {
    const user = auth.currentUser;
    if (!user || !user.email) {
      return {
        success: false,
        error: 'No authenticated user found.',
      };
    }

    // Re-authenticate with current password
    const credential = EmailAuthProvider.credential(user.email, currentPassword);
    await reauthenticateWithCredential(user, credential);

    // Update password
    await updatePassword(user, newPassword);

    return { success: true };
  } catch (error) {
    const authError = error as AuthError;
    const errorMessages: Record<string, string> = {
      'auth/wrong-password': 'Current password is incorrect.',
      'auth/invalid-credential': 'Current password is incorrect.',
      'auth/weak-password': 'New password is too weak. Use at least 6 characters.',
      'auth/requires-recent-login': 'Please log out and log back in before changing your password.',
    };

    return {
      success: false,
      error: errorMessages[authError.code] || 'Failed to change password. Please try again.',
    };
  }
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
