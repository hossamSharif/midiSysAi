/**
 * Firebase Error Handling Utilities
 * FR-014: Provide error handling with user-friendly messages for all database operations
 */

export type ErrorCode =
  // Auth errors
  | 'auth/invalid-email'
  | 'auth/user-disabled'
  | 'auth/user-not-found'
  | 'auth/wrong-password'
  | 'auth/invalid-credential'
  | 'auth/too-many-requests'
  | 'auth/network-request-failed'
  | 'auth/email-already-in-use'
  | 'auth/weak-password'
  // Firestore errors
  | 'permission-denied'
  | 'not-found'
  | 'already-exists'
  | 'resource-exhausted'
  | 'unavailable'
  | 'cancelled'
  | 'data-loss'
  | 'failed-precondition'
  // App-specific errors
  | 'user/inactive'
  | 'user/no-clinic'
  | 'clinic/not-found'
  | 'network/offline'
  | 'unknown';

interface ErrorMessages {
  en: string;
  ar: string;
}

const errorMessages: Record<ErrorCode, ErrorMessages> = {
  // Auth errors
  'auth/invalid-email': {
    en: 'Invalid email address format.',
    ar: 'صيغة البريد الإلكتروني غير صالحة.',
  },
  'auth/user-disabled': {
    en: 'This account has been disabled. Please contact your administrator.',
    ar: 'تم تعطيل هذا الحساب. يرجى الاتصال بالمسؤول.',
  },
  'auth/user-not-found': {
    en: 'No account found with this email address.',
    ar: 'لا يوجد حساب بهذا البريد الإلكتروني.',
  },
  'auth/wrong-password': {
    en: 'Incorrect password. Please try again.',
    ar: 'كلمة المرور غير صحيحة. يرجى المحاولة مرة أخرى.',
  },
  'auth/invalid-credential': {
    en: 'Invalid email or password. Please check your credentials.',
    ar: 'البريد الإلكتروني أو كلمة المرور غير صحيحة.',
  },
  'auth/too-many-requests': {
    en: 'Too many failed attempts. Please wait a few minutes and try again.',
    ar: 'محاولات فاشلة كثيرة. يرجى الانتظار بضع دقائق والمحاولة مرة أخرى.',
  },
  'auth/network-request-failed': {
    en: 'Network error. Please check your internet connection.',
    ar: 'خطأ في الشبكة. يرجى التحقق من اتصالك بالإنترنت.',
  },
  'auth/email-already-in-use': {
    en: 'This email address is already registered.',
    ar: 'هذا البريد الإلكتروني مسجل بالفعل.',
  },
  'auth/weak-password': {
    en: 'Password is too weak. Please use a stronger password.',
    ar: 'كلمة المرور ضعيفة جداً. يرجى استخدام كلمة مرور أقوى.',
  },

  // Firestore errors
  'permission-denied': {
    en: 'You do not have permission to perform this action.',
    ar: 'ليس لديك صلاحية لتنفيذ هذا الإجراء.',
  },
  'not-found': {
    en: 'The requested data was not found.',
    ar: 'البيانات المطلوبة غير موجودة.',
  },
  'already-exists': {
    en: 'This record already exists.',
    ar: 'هذا السجل موجود بالفعل.',
  },
  'resource-exhausted': {
    en: 'Service temporarily unavailable. Please try again later.',
    ar: 'الخدمة غير متاحة مؤقتاً. يرجى المحاولة لاحقاً.',
  },
  'unavailable': {
    en: 'Service is currently unavailable. Please try again later.',
    ar: 'الخدمة غير متاحة حالياً. يرجى المحاولة لاحقاً.',
  },
  'cancelled': {
    en: 'Operation was cancelled.',
    ar: 'تم إلغاء العملية.',
  },
  'data-loss': {
    en: 'Data loss occurred. Please contact support.',
    ar: 'حدث فقدان للبيانات. يرجى الاتصال بالدعم.',
  },
  'failed-precondition': {
    en: 'A required database index is missing. Please contact your administrator.',
    ar: 'فهرس قاعدة البيانات المطلوب مفقود. يرجى الاتصال بالمسؤول.',
  },

  // App-specific errors
  'user/inactive': {
    en: 'Your account is inactive. Please contact your administrator.',
    ar: 'حسابك غير نشط. يرجى الاتصال بالمسؤول.',
  },
  'user/no-clinic': {
    en: 'No clinic associated with your account.',
    ar: 'لا توجد عيادة مرتبطة بحسابك.',
  },
  'clinic/not-found': {
    en: 'Clinic not found. Please contact support.',
    ar: 'العيادة غير موجودة. يرجى الاتصال بالدعم.',
  },
  'network/offline': {
    en: 'You are offline. Some features may be unavailable.',
    ar: 'أنت غير متصل بالإنترنت. قد تكون بعض الميزات غير متاحة.',
  },
  'unknown': {
    en: 'An unexpected error occurred. Please try again.',
    ar: 'حدث خطأ غير متوقع. يرجى المحاولة مرة أخرى.',
  },
};

/**
 * Get user-friendly error message
 * @param code - Error code from Firebase or app
 * @param language - 'en' or 'ar'
 * @returns User-friendly error message
 */
export function getErrorMessage(code: string, language: 'en' | 'ar' = 'en'): string {
  const normalizedCode = code as ErrorCode;
  const messages = errorMessages[normalizedCode] || errorMessages['unknown'];
  return messages[language];
}

/**
 * Create a standardized error object
 */
export interface AppError {
  code: ErrorCode;
  message: string;
  originalError?: unknown;
}

/**
 * Parse Firebase error into AppError
 */
export function parseFirebaseError(error: unknown, language: 'en' | 'ar' = 'en'): AppError {
  if (error && typeof error === 'object' && 'code' in error) {
    const code = (error as { code: string }).code as ErrorCode;
    return {
      code,
      message: getErrorMessage(code, language),
      originalError: error,
    };
  }

  return {
    code: 'unknown',
    message: getErrorMessage('unknown', language),
    originalError: error,
  };
}

/**
 * Check if error is a network error
 */
export function isNetworkError(error: unknown): boolean {
  if (error && typeof error === 'object' && 'code' in error) {
    const code = (error as { code: string }).code;
    return code === 'auth/network-request-failed' || code === 'unavailable';
  }
  return false;
}

/**
 * Check if error is a permission error
 */
export function isPermissionError(error: unknown): boolean {
  if (error && typeof error === 'object' && 'code' in error) {
    const code = (error as { code: string }).code;
    return code === 'permission-denied';
  }
  return false;
}
