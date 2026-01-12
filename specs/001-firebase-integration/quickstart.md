# Quickstart: Firebase Backend Integration

**Feature**: 001-firebase-integration
**Date**: 2026-01-12

This guide provides step-by-step instructions for setting up the Firebase backend for the clinic management SaaS.

---

## Prerequisites

- Node.js 22.x or later
- npm 10.x or later
- Firebase account (Blaze plan for production)
- Git

---

## 1. Firebase Project Setup

### Create Firebase Project

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Click "Create a project"
3. Name: `medisys-clinic-management` (or your preferred name)
4. Enable Google Analytics (optional)
5. Wait for project creation

### Enable Services

1. **Authentication**
   - Go to Build → Authentication → Get started
   - Click "Email/Password" provider
   - Enable "Email/Password" (not passwordless)
   - Save

2. **Firestore Database**
   - Go to Build → Firestore Database → Create database
   - Select "Start in production mode"
   - Choose region closest to your users (e.g., `us-central1`)
   - Create

3. **Get Configuration**
   - Go to Project Settings (gear icon)
   - Scroll to "Your apps" → Web app (</> icon)
   - Register app with nickname: `clinic-web`
   - Copy the `firebaseConfig` object

---

## 2. Local Environment Setup

### Install Dependencies

```bash
# Navigate to project root
cd medisys-saas-clinic-management

# Install Firebase SDK
npm install firebase@^10.0.0

# Install dev dependencies for emulators
npm install -D firebase-tools
```

### Environment Variables

Create `.env.local` in project root:

```env
# Firebase Configuration
VITE_FIREBASE_API_KEY=your-api-key
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your-sender-id
VITE_FIREBASE_APP_ID=your-app-id

# Existing keys
GEMINI_API_KEY=your-gemini-key
```

### Firebase Configuration File

Create `services/firebase/config.ts`:

```typescript
import { initializeApp } from 'firebase/app';
import { getAuth, connectAuthEmulator } from 'firebase/auth';
import { getFirestore, connectFirestoreEmulator } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize services
export const auth = getAuth(app);
export const db = getFirestore(app);

// Connect to emulators in development
if (import.meta.env.DEV && import.meta.env.VITE_USE_EMULATORS === 'true') {
  connectAuthEmulator(auth, 'http://localhost:9099');
  connectFirestoreEmulator(db, 'localhost', 8080);
}

export default app;
```

---

## 3. Firebase Emulator Setup (Development)

### Initialize Firebase in Project

```bash
# Login to Firebase CLI
npx firebase login

# Initialize Firebase in project
npx firebase init

# Select:
# - Firestore
# - Emulators
# - (optionally) Authentication

# When prompted:
# - Use existing project: select your project
# - Firestore rules file: firestore.rules
# - Emulators: Auth, Firestore
# - Emulator ports: Auth=9099, Firestore=8080
```

### Create Security Rules

Create `firestore.rules` in project root:

```firestore.rules
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    function isAuthenticated() {
      return request.auth != null;
    }

    function belongsToClinic(clinicId) {
      return isAuthenticated() &&
             request.auth.token.clinicId == clinicId;
    }

    function isAdmin(clinicId) {
      return belongsToClinic(clinicId) &&
             request.auth.token.role == 'ADMIN';
    }

    function isStaff(clinicId) {
      return belongsToClinic(clinicId) &&
             request.auth.token.role in ['ADMIN', 'RECEPTIONIST'];
    }

    match /clinics/{clinicId} {
      allow read: if belongsToClinic(clinicId);
      allow write: if isAdmin(clinicId);

      match /users/{userId} {
        allow read: if belongsToClinic(clinicId);
        allow write: if isAdmin(clinicId);
      }

      match /queue/{queueId} {
        allow read, write: if isStaff(clinicId);
      }

      match /invoices/{invoiceId} {
        allow read, write: if isStaff(clinicId);
      }

      match /doctors/{doctorId} {
        allow read: if isStaff(clinicId);
        allow write: if isAdmin(clinicId);
      }

      match /services/{serviceId} {
        allow read: if isStaff(clinicId);
        allow write: if isAdmin(clinicId);
      }

      match /expenses/{expenseId} {
        allow read, write: if isStaff(clinicId);
      }

      match /doctorPayments/{paymentId} {
        allow read: if isStaff(clinicId);
        allow write: if isAdmin(clinicId);
      }
    }
  }
}
```

### Start Emulators

```bash
# Start Firebase emulators
npx firebase emulators:start

# Emulator UI available at: http://localhost:4000
# Auth emulator: http://localhost:9099
# Firestore emulator: http://localhost:8080
```

### Update Environment for Emulators

Add to `.env.local`:

```env
VITE_USE_EMULATORS=true
```

---

## 4. Initial Data Setup

### Create Test Clinic and Users

Use the Firestore Emulator UI or run this script:

```typescript
// scripts/seed-data.ts
import { doc, setDoc, Timestamp } from 'firebase/firestore';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { auth, db } from '../services/firebase/config';

async function seedData() {
  const clinicId = 'clinic_001';
  const now = Timestamp.now();

  // Create clinic document
  await setDoc(doc(db, 'clinics', clinicId), {
    id: clinicId,
    name: 'Demo Clinic',
    currency: 'USD',
    currencySymbol: '$',
    language: 'en',
    expenseCategories: ['Utilities', 'Supplies', 'Rent', 'Salaries', 'Equipment', 'Marketing', 'Other'],
    balanceCash: 0,
    balanceBank: 0,
    createdAt: now,
    updatedAt: now,
  });

  // Create admin user
  const adminAuth = await createUserWithEmailAndPassword(
    auth,
    'admin@clinic.com',
    'admin123'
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

  // Create receptionist user
  const receptionAuth = await createUserWithEmailAndPassword(
    auth,
    'reception@clinic.com',
    'reception123'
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

  // Create sample doctors
  await setDoc(doc(db, `clinics/${clinicId}/doctors`, 'doc_001'), {
    id: 'doc_001',
    name: 'Dr. Sarah Johnson',
    specialization: 'General Medicine',
    commissionRate: 30,
    totalEarned: 0,
    totalPaid: 0,
    active: true,
    createdAt: now,
    updatedAt: now,
  });

  await setDoc(doc(db, `clinics/${clinicId}/doctors`, 'doc_002'), {
    id: 'doc_002',
    name: 'Dr. Ahmed Hassan',
    specialization: 'Pediatrics',
    commissionRate: 25,
    totalEarned: 0,
    totalPaid: 0,
    active: true,
    createdAt: now,
    updatedAt: now,
  });

  // Create sample services
  await setDoc(doc(db, `clinics/${clinicId}/services`, 'svc_001'), {
    id: 'svc_001',
    name: 'General Consultation',
    description: 'Standard doctor consultation',
    price: 50,
    active: true,
    createdAt: now,
    updatedAt: now,
  });

  await setDoc(doc(db, `clinics/${clinicId}/services`, 'svc_002'), {
    id: 'svc_002',
    name: 'Follow-up Visit',
    description: 'Follow-up consultation within 30 days',
    price: 30,
    active: true,
    createdAt: now,
    updatedAt: now,
  });

  console.log('Seed data created successfully!');
}

seedData().catch(console.error);
```

### Set Custom Claims (Required for Security Rules)

Custom claims must be set via Firebase Admin SDK. Create a Cloud Function or use the Firebase console:

```typescript
// Example Cloud Function to set claims
import * as admin from 'firebase-admin';

export const setUserClaims = functions.https.onCall(async (data, context) => {
  // Verify caller is admin (implement your verification logic)

  const { uid, clinicId, role } = data;

  await admin.auth().setCustomUserClaims(uid, {
    clinicId,
    role,
  });

  return { success: true };
});
```

---

## 5. Running the Application

### Development Mode

```bash
# Terminal 1: Start Firebase emulators
npx firebase emulators:start

# Terminal 2: Start Vite dev server
npm run dev
```

### Access the Application

1. Open http://localhost:3000
2. Login with test credentials:
   - Admin: `admin@clinic.com` / `admin123`
   - Receptionist: `reception@clinic.com` / `reception123`

---

## 6. Deployment

### Deploy Security Rules

```bash
npx firebase deploy --only firestore:rules
```

### Deploy Indexes

Create `firestore.indexes.json`:

```json
{
  "indexes": [
    {
      "collectionGroup": "invoices",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "createdAt", "order": "DESCENDING" }
      ]
    },
    {
      "collectionGroup": "expenses",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "date", "order": "DESCENDING" },
        { "fieldPath": "approved", "order": "ASCENDING" }
      ]
    },
    {
      "collectionGroup": "queue",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "status", "order": "ASCENDING" },
        { "fieldPath": "order", "order": "ASCENDING" }
      ]
    },
    {
      "collectionGroup": "doctorPayments",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "doctorId", "order": "ASCENDING" },
        { "fieldPath": "date", "order": "DESCENDING" }
      ]
    }
  ]
}
```

Deploy:

```bash
npx firebase deploy --only firestore:indexes
```

### Production Build

```bash
# Build for production
npm run build

# Deploy to hosting (if using Firebase Hosting)
npx firebase deploy --only hosting
```

---

## 7. Troubleshooting

### Common Issues

**"Permission denied" errors**
- Verify user has correct custom claims (clinicId, role)
- Check security rules syntax
- Ensure user is authenticated before accessing data

**Emulator connection issues**
- Verify emulators are running on correct ports
- Check `VITE_USE_EMULATORS=true` is set
- Clear browser cache/localStorage

**Auth state not persisting**
- Check `browserLocalPersistence` is configured
- Verify no conflicting auth state handlers

### Debug Mode

Add to `services/firebase/config.ts`:

```typescript
if (import.meta.env.DEV) {
  // Enable Firestore debug logging
  import('firebase/firestore').then(({ setLogLevel }) => {
    setLogLevel('debug');
  });
}
```

---

## 8. Migration from localStorage

When ready to migrate existing localStorage data:

1. Export current localStorage data
2. Transform to Firestore format (see data-model.md)
3. Create Firebase Auth users
4. Set custom claims for each user
5. Import data to Firestore
6. Test thoroughly before removing localStorage fallback

See `research.md` Section 8 for detailed migration strategy.

---

## Quick Reference

| Service | Local URL | Production |
|---------|-----------|------------|
| App | http://localhost:3000 | Your domain |
| Emulator UI | http://localhost:4000 | N/A |
| Auth Emulator | http://localhost:9099 | Firebase Auth |
| Firestore Emulator | http://localhost:8080 | Firestore |

| Test Account | Email | Password | Role |
|--------------|-------|----------|------|
| Admin | admin@clinic.com | admin123 | ADMIN |
| Reception | reception@clinic.com | reception123 | RECEPTIONIST |
