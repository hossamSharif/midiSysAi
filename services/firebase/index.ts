/**
 * Firebase Services - Barrel Export
 * Single entry point for all Firebase-related functionality
 */

// Configuration and initialization
export { auth, db } from './config';

// Authentication
export {
  signIn,
  signOut,
  onAuthChange,
  getCurrentUser,
  getAuthErrorMessageArabic,
  type AuthUser,
  type AuthResult,
} from './auth';

// Firestore operations
export {
  getCollectionPath,
  getDocument,
  getDocuments,
  createDocument,
  setDocument,
  updateDocument,
  deleteDocument,
  subscribeToCollection,
  subscribeToDocument,
  type FirestoreResult,
} from './firestore';

// React hooks
export {
  useCollection,
  useDocument,
  useRealtimeCollection,
  useRealtimeDocument,
  useMutation,
  orderBy,
  where,
} from './hooks';

// Error handling
export {
  getErrorMessage,
  parseFirebaseError,
  isNetworkError,
  isPermissionError,
  type AppError,
  type ErrorCode,
} from './errors';
