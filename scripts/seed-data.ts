/**
 * Seed Data Script
 * T073: Create seed data script for development/testing
 *
 * Usage:
 *   npx ts-node scripts/seed-data.ts
 *
 * Prerequisites:
 *   - Firebase emulators running: npx firebase emulators:start
 *   - VITE_USE_EMULATORS=true in .env.local
 *
 * This script creates:
 *   - 1 clinic document
 *   - 2 users (admin + receptionist)
 *   - 2 doctors
 *   - 3 services
 *   - Sample expense categories
 */

import { initializeApp } from 'firebase/app';
import {
  getAuth,
  connectAuthEmulator,
  createUserWithEmailAndPassword,
} from 'firebase/auth';
import {
  getFirestore,
  connectFirestoreEmulator,
  doc,
  setDoc,
  Timestamp,
} from 'firebase/firestore';

// Firebase configuration for emulator
const firebaseConfig = {
  apiKey: 'demo-api-key',
  authDomain: 'demo-project.firebaseapp.com',
  projectId: 'demo-project',
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// Connect to emulators
connectAuthEmulator(auth, 'http://localhost:9099', { disableWarnings: true });
connectFirestoreEmulator(db, 'localhost', 8080);

async function seedData() {
  console.log('Starting seed data creation...\n');

  const clinicId = 'clinic_001';
  const now = Timestamp.now();

  // 1. Create clinic document
  console.log('Creating clinic document...');
  await setDoc(doc(db, 'clinics', clinicId), {
    id: clinicId,
    name: 'Medisys Demo Clinic',
    currency: 'USD',
    currencySymbol: '$',
    language: 'en',
    expenseCategories: [
      'Utilities',
      'Supplies',
      'Rent',
      'Salaries',
      'Equipment',
      'Marketing',
      'Maintenance',
      'Insurance',
      'Other',
    ],
    balanceCash: 5000,
    balanceBank: 15000,
    createdAt: now,
    updatedAt: now,
  });
  console.log('  Clinic created: Medisys Demo Clinic');

  // 2. Create admin user
  console.log('\nCreating admin user...');
  try {
    const adminAuth = await createUserWithEmailAndPassword(
      auth,
      'admin@clinic.com',
      'password'
    );

    await setDoc(doc(db, `clinics/${clinicId}/users`, adminAuth.user.uid), {
      id: adminAuth.user.uid,
      authUid: adminAuth.user.uid,
      email: 'admin@clinic.com',
      name: 'Admin User',
      role: 'ADMIN',
      active: true,
      createdAt: now,
      updatedAt: now,
    });
    console.log('  Admin created: admin@clinic.com / password');
  } catch (err: any) {
    if (err.code === 'auth/email-already-in-use') {
      console.log('  Admin already exists, skipping...');
    } else {
      throw err;
    }
  }

  // 3. Create receptionist user
  console.log('Creating receptionist user...');
  try {
    const receptionAuth = await createUserWithEmailAndPassword(
      auth,
      'reception@clinic.com',
      'password'
    );

    await setDoc(doc(db, `clinics/${clinicId}/users`, receptionAuth.user.uid), {
      id: receptionAuth.user.uid,
      authUid: receptionAuth.user.uid,
      email: 'reception@clinic.com',
      name: 'Reception Staff',
      role: 'RECEPTIONIST',
      active: true,
      createdAt: now,
      updatedAt: now,
    });
    console.log('  Receptionist created: reception@clinic.com / password');
  } catch (err: any) {
    if (err.code === 'auth/email-already-in-use') {
      console.log('  Receptionist already exists, skipping...');
    } else {
      throw err;
    }
  }

  // 4. Create inactive user for testing T023
  console.log('Creating inactive user for testing...');
  try {
    const inactiveAuth = await createUserWithEmailAndPassword(
      auth,
      'inactive@clinic.com',
      'password'
    );

    await setDoc(doc(db, `clinics/${clinicId}/users`, inactiveAuth.user.uid), {
      id: inactiveAuth.user.uid,
      authUid: inactiveAuth.user.uid,
      email: 'inactive@clinic.com',
      name: 'Inactive User',
      role: 'RECEPTIONIST',
      active: false,
      createdAt: now,
      updatedAt: now,
    });
    console.log('  Inactive user created: inactive@clinic.com / password (login should be denied)');
  } catch (err: any) {
    if (err.code === 'auth/email-already-in-use') {
      console.log('  Inactive user already exists, skipping...');
    } else {
      throw err;
    }
  }

  // 5. Create doctors
  console.log('\nCreating doctors...');
  await setDoc(doc(db, `clinics/${clinicId}/doctors`, 'doc_001'), {
    id: 'doc_001',
    name: 'Dr. Sarah Johnson',
    specialization: 'General Medicine',
    commissionRate: 30,
    totalEarned: 1500,
    totalPaid: 1000,
    active: true,
    createdAt: now,
    updatedAt: now,
  });
  console.log('  Dr. Sarah Johnson (General Medicine, 30% commission)');

  await setDoc(doc(db, `clinics/${clinicId}/doctors`, 'doc_002'), {
    id: 'doc_002',
    name: 'Dr. Ahmed Hassan',
    specialization: 'Pediatrics',
    commissionRate: 25,
    totalEarned: 2000,
    totalPaid: 1500,
    active: true,
    createdAt: now,
    updatedAt: now,
  });
  console.log('  Dr. Ahmed Hassan (Pediatrics, 25% commission)');

  await setDoc(doc(db, `clinics/${clinicId}/doctors`, 'doc_003'), {
    id: 'doc_003',
    name: 'Dr. Maria Garcia',
    specialization: 'Dermatology',
    commissionRate: 35,
    totalEarned: 0,
    totalPaid: 0,
    active: true,
    createdAt: now,
    updatedAt: now,
  });
  console.log('  Dr. Maria Garcia (Dermatology, 35% commission)');

  // 6. Create services
  console.log('\nCreating services...');
  await setDoc(doc(db, `clinics/${clinicId}/services`, 'svc_001'), {
    id: 'svc_001',
    name: 'General Consultation',
    description: 'Standard doctor consultation for general health concerns',
    price: 50,
    active: true,
    createdAt: now,
    updatedAt: now,
  });
  console.log('  General Consultation ($50)');

  await setDoc(doc(db, `clinics/${clinicId}/services`, 'svc_002'), {
    id: 'svc_002',
    name: 'Follow-up Visit',
    description: 'Follow-up consultation within 30 days of initial visit',
    price: 30,
    active: true,
    createdAt: now,
    updatedAt: now,
  });
  console.log('  Follow-up Visit ($30)');

  await setDoc(doc(db, `clinics/${clinicId}/services`, 'svc_003'), {
    id: 'svc_003',
    name: 'Specialist Consultation',
    description: 'Extended consultation with specialist physician',
    price: 100,
    active: true,
    createdAt: now,
    updatedAt: now,
  });
  console.log('  Specialist Consultation ($100)');

  await setDoc(doc(db, `clinics/${clinicId}/services`, 'svc_004'), {
    id: 'svc_004',
    name: 'Lab Work - Basic',
    description: 'Basic laboratory tests including blood work',
    price: 75,
    active: true,
    createdAt: now,
    updatedAt: now,
  });
  console.log('  Lab Work - Basic ($75)');

  // 7. Create sample invoices
  console.log('\nCreating sample invoices...');
  const yesterday = Timestamp.fromMillis(Date.now() - 24 * 60 * 60 * 1000);
  await setDoc(doc(db, `clinics/${clinicId}/invoices`, 'inv_001'), {
    id: 'inv_001',
    patientName: 'John Smith',
    patientPhone: '555-0101',
    doctorId: 'doc_001',
    doctorName: 'Dr. Sarah Johnson',
    services: [
      { serviceId: 'svc_001', serviceName: 'General Consultation', price: 50, discount: 0 },
    ],
    totalAmount: 50,
    discountTotal: 0,
    netAmount: 50,
    paymentMethod: 'CASH',
    status: 'PAID',
    comments: 'Regular checkup',
    receptionistId: 'reception_001',
    createdAt: yesterday,
  });
  console.log('  Invoice #001: John Smith - $50 (CASH)');

  await setDoc(doc(db, `clinics/${clinicId}/invoices`, 'inv_002'), {
    id: 'inv_002',
    patientName: 'Emily Davis',
    patientPhone: '555-0102',
    doctorId: 'doc_002',
    doctorName: 'Dr. Ahmed Hassan',
    services: [
      { serviceId: 'svc_003', serviceName: 'Specialist Consultation', price: 100, discount: 10 },
      { serviceId: 'svc_004', serviceName: 'Lab Work - Basic', price: 75, discount: 0 },
    ],
    totalAmount: 175,
    discountTotal: 10,
    netAmount: 165,
    paymentMethod: 'BANK',
    status: 'PAID',
    comments: 'Pediatric consultation with labs',
    receptionistId: 'reception_001',
    createdAt: now,
  });
  console.log('  Invoice #002: Emily Davis - $165 (BANK)');

  // 8. Create sample expenses
  console.log('\nCreating sample expenses...');
  await setDoc(doc(db, `clinics/${clinicId}/expenses`, 'exp_001'), {
    id: 'exp_001',
    description: 'Monthly electricity bill',
    amount: 250,
    category: 'Utilities',
    date: yesterday,
    approved: true,
    addedBy: 'Admin User',
    addedByUserId: 'admin_001',
    paymentMethod: 'BANK',
    createdAt: yesterday,
    updatedAt: yesterday,
  });
  console.log('  Expense #001: Electricity - $250 (approved)');

  await setDoc(doc(db, `clinics/${clinicId}/expenses`, 'exp_002'), {
    id: 'exp_002',
    description: 'Medical supplies restock',
    amount: 500,
    category: 'Supplies',
    date: now,
    approved: false,
    addedBy: 'Reception Staff',
    addedByUserId: 'reception_001',
    paymentMethod: 'CASH',
    createdAt: now,
    updatedAt: now,
  });
  console.log('  Expense #002: Medical supplies - $500 (pending approval)');

  // 9. Create sample queue items
  console.log('\nCreating sample queue items...');
  await setDoc(doc(db, `clinics/${clinicId}/queue`, 'queue_001'), {
    id: 'queue_001',
    patientName: 'Robert Wilson',
    patientPhone: '555-0201',
    doctorId: 'doc_001',
    doctorName: 'Dr. Sarah Johnson',
    status: 'WAITING',
    priority: 'NORMAL',
    order: 1,
    checkInTime: now,
    createdAt: now,
    updatedAt: now,
  });
  console.log('  Queue #001: Robert Wilson - WAITING (Normal priority)');

  await setDoc(doc(db, `clinics/${clinicId}/queue`, 'queue_002'), {
    id: 'queue_002',
    patientName: 'Lisa Anderson',
    patientPhone: '555-0202',
    doctorId: 'doc_002',
    doctorName: 'Dr. Ahmed Hassan',
    status: 'WAITING',
    priority: 'URGENT',
    order: 2,
    checkInTime: Timestamp.fromMillis(Date.now() - 15 * 60 * 1000),
    createdAt: now,
    updatedAt: now,
  });
  console.log('  Queue #002: Lisa Anderson - WAITING (Urgent priority)');

  await setDoc(doc(db, `clinics/${clinicId}/queue`, 'queue_003'), {
    id: 'queue_003',
    patientName: 'Michael Brown',
    patientPhone: '555-0203',
    doctorId: 'doc_001',
    doctorName: 'Dr. Sarah Johnson',
    status: 'IN_PROGRESS',
    priority: 'NORMAL',
    order: 1,
    checkInTime: Timestamp.fromMillis(Date.now() - 30 * 60 * 1000),
    startTime: Timestamp.fromMillis(Date.now() - 10 * 60 * 1000),
    createdAt: now,
    updatedAt: now,
  });
  console.log('  Queue #003: Michael Brown - IN_PROGRESS');

  console.log('\n' + '='.repeat(50));
  console.log('Seed data created successfully!');
  console.log('='.repeat(50));
  console.log('\nTest credentials:');
  console.log('  Admin:        admin@clinic.com / password');
  console.log('  Receptionist: reception@clinic.com / password');
  console.log('  Inactive:     inactive@clinic.com / password (should fail)');
  console.log('\nNote: Custom claims must be set via Firebase Admin SDK');
  console.log('for security rules to work properly in production.');
}

// Run the seed function
seedData()
  .then(() => {
    console.log('\nDone! Press Ctrl+C to exit.');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\nError creating seed data:', error);
    process.exit(1);
  });
