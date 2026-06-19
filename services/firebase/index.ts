/**
 * Firebase Services - Barrel Export
 * Single entry point for all Firebase-related functionality
 */

// Configuration and initialization
export { auth, db, storage } from './config';

// Authentication
export {
  signIn,
  signOut,
  onAuthChange,
  getCurrentUser,
  getAuthErrorMessageArabic,
  changePassword,
  type AuthUser,
  type AuthResult,
} from './auth';

// Storage
export {
  uploadClinicLogo,
  deleteClinicLogo,
  uploadInvoiceAttachment,
  deleteInvoiceAttachment,
} from './storage';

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
  type SnapshotMetadata,
  // T026: Clinic document operations
  type ClinicDocument,
  getClinicDocument,
  updateClinicSettings,
  updateClinicBalances,
  updateExpenseCategories,
  subscribeToClinicDocument,
  // T029+T032: Invoice with balance
  type CommissionEntry,
  createInvoiceWithBalanceUpdate,
  updateInvoiceWithBalanceUpdate,
  deleteInvoiceWithBalanceUpdate,
  // T030+T032: Expense with balance
  createExpenseWithBalanceUpdate,
  updateExpenseApprovalWithBalanceUpdate,
  updateExpenseWithBalanceUpdate,
  deleteExpenseWithBalanceUpdate,
  // T031+T032: Doctor payment with balance
  createDoctorPaymentWithBalanceUpdate,
  updateDoctorPaymentWithBalanceUpdate,
  deleteDoctorPaymentWithBalanceUpdate,
  // Balance recalculation / reconciliation
  recalculateBalances,
  recalculateDoctorBalances,
  // T043: Validation helpers
  validateDoctor,
  validateService,
  validateInvoice,
  validateExpense,
  validateDoctorPayment,
  validateQueueItem,
  // T045-T049: Queue operations
  type FirestoreQueueItem,
  getQueueItems,
  createQueueItem,
  updateQueueItem,
  updateQueueItemStatus,
  updateQueueItemOrder,
  updateQueueItemPriority,
  batchUpdateQueueOrder,
  deleteQueueItem,
  subscribeToQueue,
  fromFirestoreQueueItem,
} from './firestore';

// React hooks
export {
  useCollection,
  useDocument,
  useRealtimeCollection,
  useRealtimeDocument,
  useMutation,
  useClinicData,
  useQueueListener,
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
