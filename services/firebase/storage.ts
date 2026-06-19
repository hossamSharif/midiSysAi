/**
 * Firebase Storage Service - Logo upload/delete
 * Uses a fixed path (clinics/{clinicId}/logo) to avoid needing listAll permissions.
 */

import { ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';
import { storage } from './config';

const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2MB
const LOGO_PATH = (clinicId: string) => `clinics/${clinicId}/logo`;
const INVOICE_ATTACHMENT_PATH = (clinicId: string, fileId: string) =>
  `clinics/${clinicId}/invoices/${fileId}`;

interface StorageResult {
  success: boolean;
  url?: string;
  error?: string;
}

/**
 * Upload a clinic logo to Firebase Storage
 * Validates file type (image/*) and size (max 2MB)
 * Uses a fixed path so each upload overwrites the previous logo.
 */
export async function uploadClinicLogo(
  clinicId: string,
  file: File,
  language: 'en' | 'ar' = 'en'
): Promise<StorageResult> {
  // Validate file type
  if (!file.type.startsWith('image/')) {
    return {
      success: false,
      error: language === 'ar' ? 'يرجى اختيار ملف صورة صالح.' : 'Please select a valid image file.',
    };
  }

  // Validate file size
  if (file.size > MAX_FILE_SIZE) {
    return {
      success: false,
      error: language === 'ar'
        ? 'حجم الصورة يجب أن يكون أقل من 2 ميجابايت.'
        : 'Image size must be less than 2MB.',
    };
  }

  try {
    // Use a fixed path - uploadBytes overwrites any existing file at the same path
    const storageRef = ref(storage, LOGO_PATH(clinicId));

    // Upload file with correct content type
    await uploadBytes(storageRef, file, {
      contentType: file.type,
    });

    // Get download URL
    const url = await getDownloadURL(storageRef);

    return { success: true, url };
  } catch (error) {
    console.error('Failed to upload logo:', error);
    return {
      success: false,
      error: language === 'ar'
        ? 'فشل رفع الصورة. يرجى المحاولة مرة أخرى.'
        : 'Failed to upload image. Please try again.',
    };
  }
}

/**
 * Upload an invoice attachment image to Firebase Storage.
 * Validates file type (image/*) and size (max 2MB).
 * Uses a unique per-upload path so attachments never collide and the
 * not-yet-created invoice id is not required.
 * Returns the download URL plus the storage path (needed to delete later).
 */
export async function uploadInvoiceAttachment(
  clinicId: string,
  file: File,
  language: 'en' | 'ar' = 'en'
): Promise<StorageResult & { path?: string }> {
  // Validate file type
  if (!file.type.startsWith('image/')) {
    return {
      success: false,
      error: language === 'ar' ? 'يرجى اختيار ملف صورة صالح.' : 'Please select a valid image file.',
    };
  }

  // Validate file size
  if (file.size > MAX_FILE_SIZE) {
    return {
      success: false,
      error: language === 'ar'
        ? 'حجم الصورة يجب أن يكون أقل من 2 ميجابايت.'
        : 'Image size must be less than 2MB.',
    };
  }

  try {
    const path = INVOICE_ATTACHMENT_PATH(clinicId, crypto.randomUUID());
    const storageRef = ref(storage, path);

    await uploadBytes(storageRef, file, {
      contentType: file.type,
    });

    const url = await getDownloadURL(storageRef);

    return { success: true, url, path };
  } catch (error) {
    console.error('Failed to upload invoice attachment:', error);
    return {
      success: false,
      error: language === 'ar'
        ? 'فشل رفع الصورة. يرجى المحاولة مرة أخرى.'
        : 'Failed to upload image. Please try again.',
    };
  }
}

/**
 * Delete an invoice attachment from Firebase Storage by its storage path.
 * Gracefully ignores a missing file (like deleteClinicLogo).
 */
export async function deleteInvoiceAttachment(path: string): Promise<StorageResult> {
  try {
    const storageRef = ref(storage, path);
    await deleteObject(storageRef);
    return { success: true };
  } catch (error: any) {
    if (error?.code === 'storage/object-not-found') {
      return { success: true };
    }
    console.error('Failed to delete invoice attachment:', error);
    return {
      success: false,
      error: 'Failed to delete attachment.',
    };
  }
}

/**
 * Delete the clinic logo from Firebase Storage
 * Deletes the known fixed path directly (no listAll needed).
 */
export async function deleteClinicLogo(clinicId: string): Promise<StorageResult> {
  try {
    const storageRef = ref(storage, LOGO_PATH(clinicId));
    await deleteObject(storageRef);
    return { success: true };
  } catch (error: any) {
    // If the file doesn't exist, that's fine
    if (error?.code === 'storage/object-not-found') {
      return { success: true };
    }
    console.error('Failed to delete logo:', error);
    return {
      success: false,
      error: 'Failed to delete logo.',
    };
  }
}
