# Research: Firebase Backend Integration

**Feature**: 001-firebase-integration
**Date**: 2026-01-12
**Status**: Complete

## Executive Summary

This document consolidates research findings for integrating Firebase into the clinic management SaaS. All technical decisions have been resolved based on Firebase best practices, the existing codebase structure, and the requirements from the feature specification.

---

## 1. Firebase SDK Selection

### Decision: Firebase JavaScript SDK v10+ (Modular)

### Rationale
- **Tree-shaking support**: Modular SDK allows importing only needed functions, reducing bundle size
- **React compatibility**: Works seamlessly with React 19 and Vite 6
- **TypeScript support**: Full type definitions included
- **Active maintenance**: Latest Firebase features and security updates

### Alternatives Considered
- **Firebase v8 (Namespaced SDK)**: Rejected - larger bundle, deprecated patterns
- **React Firebase Hooks library**: Rejected - adds dependency; custom hooks preferred for control

### Implementation
```typescript
// Modular imports (recommended)
import { initializeApp } from 'firebase/app';
import { getAuth, onAuthStateChanged } from 'firebase/auth';
import { getFirestore, collection, onSnapshot } from 'firebase/firestore';
```

---

## 2. Authentication Architecture

### Decision: Firebase Auth with Email/Password + Custom Claims

### Rationale
- **Email/password**: Matches existing user model (email + password login)
- **Custom claims**: Store `clinicId` and `role` in JWT for security rules
- **Token refresh**: Firebase handles automatic refresh; meets FR-002a requirement
- **Session persistence**: Use `browserLocalPersistence` for cross-session persistence

### Key Patterns

#### Session Persistence
```typescript
import { getAuth, setPersistence, browserLocalPersistence } from 'firebase/auth';

const auth = getAuth();
await setPersistence(auth, browserLocalPersistence);
// User sessions persist across browser restarts (FR-002)
```

#### Auth State Observer
```typescript
import { onAuthStateChanged } from 'firebase/auth';

onAuthStateChanged(auth, async (user) => {
  if (user) {
    // User signed in - get custom claims for role/clinic
    const token = await user.getIdTokenResult();
    const { clinicId, role } = token.claims;
    // Initialize clinic context
  } else {
    // User signed out - clear app state
  }
});
```

#### Custom Claims (Admin SDK - backend setup required)
```javascript
// One-time setup per user via Firebase Admin SDK or Cloud Function
admin.auth().setCustomUserClaims(uid, {
  clinicId: 'clinic_123',
  role: 'ADMIN' // or 'RECEPTIONIST'
});
```

### Migration Strategy
1. Create Firebase Auth users for existing localStorage users
2. Set custom claims for clinicId and role
3. Delete password field from Firestore user documents (security)

---

## 3. Firestore Data Modeling

### Decision: Tenant-Prefixed Collections with Subcollections

### Rationale
- **Data isolation**: `/clinics/{clinicId}/...` path ensures tenant separation
- **Security rules**: Simple wildcard matching on clinicId
- **Query performance**: Subcollections scale independently
- **Cost optimization**: Only query within tenant scope

### Collection Structure
```
/clinics/{clinicId}
  ├── /users/{userId}          # Staff accounts (mirrors Auth)
  ├── /doctors/{doctorId}      # Medical professionals
  ├── /services/{serviceId}    # Billable services
  ├── /invoices/{invoiceId}    # Financial records
  ├── /expenses/{expenseId}    # Operational costs
  ├── /doctorPayments/{paymentId}  # Commission payouts
  ├── /queue/{queueItemId}     # Patient queue (real-time)
  └── /settings/{settingId}    # Clinic configuration

/clinics/{clinicId}            # Clinic metadata document
  {
    name: string,
    currency: string,
    language: string,
    createdAt: Timestamp,
    expenseCategories: string[]
  }
```

### Alternatives Considered
- **Flat collections with clinicId field**: Rejected - requires composite indexes, no natural isolation
- **Separate databases per tenant**: Rejected - overkill for <1K records, higher cost

---

## 4. Real-Time Synchronization

### Decision: Firestore onSnapshot Listeners for Queue Collection

### Rationale
- **Instant updates**: Queue changes propagate in <2 seconds (SC-003)
- **Automatic reconnection**: Firebase handles network drops
- **Offline support**: Local cache serves reads during disconnection
- **Cost-effective**: Only listen to queue collection; other data uses one-time reads

### Implementation Pattern
```typescript
import { collection, onSnapshot, query, orderBy } from 'firebase/firestore';

// QueueManager component
const queueRef = collection(db, `clinics/${clinicId}/queue`);
const q = query(queueRef, orderBy('checkInTime', 'asc'));

const unsubscribe = onSnapshot(q, (snapshot) => {
  const items = snapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data()
  }));
  setQueue(items);
});

// Cleanup on unmount
return () => unsubscribe();
```

### Other Collections
- **Invoices, Doctors, Services, Expenses**: One-time fetch + manual refresh
- **Settings**: One-time fetch on login, refresh on save

---

## 5. Offline Persistence

### Decision: Enable Firestore Offline Persistence (Default)

### Rationale
- **Read capability**: Meets FR-011 for 30-second disconnection tolerance
- **Automatic sync**: Queued writes sync when reconnected
- **No code changes**: Built into Firestore SDK
- **Browser support**: Works in all modern browsers

### Configuration
```typescript
// Firestore persistence is enabled by default in v10+
// For explicit multi-tab support:
import { enableMultiTabIndexedDbPersistence } from 'firebase/firestore';

try {
  await enableMultiTabIndexedDbPersistence(db);
} catch (err) {
  if (err.code === 'failed-precondition') {
    // Multiple tabs open - only one can enable persistence
    console.warn('Persistence available in first tab only');
  } else if (err.code === 'unimplemented') {
    // Browser doesn't support IndexedDB
    console.warn('Offline persistence not available');
  }
}
```

---

## 6. Security Rules Design

### Decision: Role-Based Access with Tenant Isolation

### Rationale
- **Defense in depth**: Server-side rules enforce what UI hides
- **Custom claims validation**: Role and clinicId from auth token
- **Granular permissions**: Receptionist vs Admin access control

### Security Rules Pattern
```firestore.rules
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    // Helper functions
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

    // Clinic document
    match /clinics/{clinicId} {
      allow read: if belongsToClinic(clinicId);
      allow write: if isAdmin(clinicId);

      // Users subcollection - Admin only
      match /users/{userId} {
        allow read: if belongsToClinic(clinicId);
        allow write: if isAdmin(clinicId);
      }

      // Queue - All staff can CRUD
      match /queue/{queueId} {
        allow read, write: if isStaff(clinicId);
      }

      // Invoices - All staff can CRUD
      match /invoices/{invoiceId} {
        allow read, write: if isStaff(clinicId);
      }

      // Doctors - Read all, write Admin only
      match /doctors/{doctorId} {
        allow read: if isStaff(clinicId);
        allow write: if isAdmin(clinicId);
      }

      // Services - Read all, write Admin only
      match /services/{serviceId} {
        allow read: if isStaff(clinicId);
        allow write: if isAdmin(clinicId);
      }

      // Expenses - All staff can CRUD
      match /expenses/{expenseId} {
        allow read, write: if isStaff(clinicId);
      }

      // Doctor Payments - All staff can read, Admin write
      match /doctorPayments/{paymentId} {
        allow read: if isStaff(clinicId);
        allow write: if isAdmin(clinicId);
      }

      // Settings - Read all, write Admin only
      match /settings/{settingId} {
        allow read: if isStaff(clinicId);
        allow write: if isAdmin(clinicId);
      }
    }
  }
}
```

---

## 7. State Management Migration

### Decision: React Context + Custom Hooks Pattern

### Rationale
- **Minimal refactoring**: Replace localStorage reads with Firestore fetches
- **Centralized state**: ClinicContext provides data to all components
- **Type safety**: Existing TypeScript types preserved
- **Incremental migration**: Components can be migrated one at a time

### Architecture
```typescript
// contexts/AuthContext.tsx
interface AuthContextType {
  user: User | null;
  clinicId: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

// contexts/ClinicContext.tsx
interface ClinicContextType {
  state: ClinicState;
  // CRUD operations for each entity
  addInvoice: (invoice: Omit<Invoice, 'id'>) => Promise<void>;
  updateInvoice: (id: string, data: Partial<Invoice>) => Promise<void>;
  deleteInvoice: (id: string) => Promise<void>;
  // ... similar for other entities
}
```

### Hook Pattern
```typescript
// services/firebase/hooks.ts
export function useQueue(clinicId: string) {
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(
      collection(db, `clinics/${clinicId}/queue`),
      orderBy('checkInTime')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      setQueue(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setLoading(false);
    });

    return unsubscribe;
  }, [clinicId]);

  return { queue, loading };
}
```

---

## 8. Data Migration Strategy

### Decision: One-Time Migration Script + Dual-Write Period

### Rationale
- **Data preservation**: SC-009 requires zero data loss
- **Gradual rollout**: Can test with subset of users first
- **Rollback capability**: localStorage remains during transition

### Migration Steps
1. **Export localStorage data**: Read `clinic_data` from browser
2. **Transform timestamps**: Convert JS timestamps to Firestore Timestamps
3. **Generate IDs**: Create Firebase Auth users, get UIDs
4. **Write to Firestore**: Batch write all collections
5. **Set custom claims**: Add clinicId/role to auth tokens
6. **Verify**: Compare counts and sample records

### Migration Script Outline
```typescript
async function migrateClinicData(localStorageData: ClinicState, clinicId: string) {
  const batch = writeBatch(db);

  // 1. Create clinic document
  batch.set(doc(db, 'clinics', clinicId), {
    name: 'Default Clinic',
    currency: localStorageData.settings.currency,
    language: localStorageData.settings.language,
    expenseCategories: localStorageData.expenseCategories,
    createdAt: serverTimestamp()
  });

  // 2. Migrate each collection
  for (const user of localStorageData.users) {
    // Create Auth user first (separate API call)
    // Then add to Firestore without password
    const { password, ...userData } = user;
    batch.set(doc(db, `clinics/${clinicId}/users`, user.id), userData);
  }

  // ... similar for doctors, services, invoices, etc.

  await batch.commit();
}
```

---

## 9. Error Handling Strategy

### Decision: Centralized Error Handler with User-Friendly Messages

### Rationale
- **SC-010**: Error messages within 1 second with actionable guidance
- **Consistency**: Same error UX across all components
- **Debugging**: Log technical details for developers

### Implementation
```typescript
// services/firebase/errors.ts
const ERROR_MESSAGES: Record<string, string> = {
  'permission-denied': 'You do not have permission to perform this action',
  'not-found': 'The requested data could not be found',
  'unavailable': 'Service temporarily unavailable. Please try again.',
  'network-request-failed': 'Network error. Check your connection.',
  'auth/wrong-password': 'Invalid email or password',
  'auth/user-not-found': 'No account found with this email',
  'auth/too-many-requests': 'Too many attempts. Please wait and try again.',
};

export function getErrorMessage(error: FirebaseError): string {
  return ERROR_MESSAGES[error.code] || 'An unexpected error occurred';
}
```

---

## 10. Testing Strategy

### Decision: Firebase Emulator Suite + Vitest

### Rationale
- **Local testing**: No cloud costs during development
- **Security rules testing**: Verify access control without deployment
- **CI/CD compatible**: Emulators run in containers

### Setup
```typescript
// tests/setup/firebase-emulator.ts
import { connectFirestoreEmulator } from 'firebase/firestore';
import { connectAuthEmulator } from 'firebase/auth';

if (process.env.NODE_ENV === 'test') {
  connectFirestoreEmulator(db, 'localhost', 8080);
  connectAuthEmulator(auth, 'http://localhost:9099');
}
```

### Test Categories
1. **Unit tests**: Service functions with mocked Firestore
2. **Integration tests**: Real emulator operations
3. **Security rules tests**: Permission verification

---

## 11. Performance Considerations

### Decision: Optimistic UI Updates + Debounced Writes

### Rationale
- **Perceived performance**: UI updates immediately, syncs in background
- **Reduced writes**: Batch rapid changes (e.g., drag-and-drop queue reordering)

### Pattern
```typescript
async function updateQueueOrder(clinicId: string, items: QueueItem[]) {
  // Optimistic update
  setQueue(items);

  // Debounced Firestore write
  const batch = writeBatch(db);
  items.forEach((item, index) => {
    batch.update(doc(db, `clinics/${clinicId}/queue`, item.id), {
      order: index
    });
  });

  try {
    await batch.commit();
  } catch (error) {
    // Rollback on failure
    refetchQueue();
    showError('Failed to save queue order');
  }
}
```

---

## 12. Cost Optimization

### Decision: Read Optimization Patterns

### Rationale
- **Blaze pricing**: Pay per read/write operation
- **Cache utilization**: Leverage offline cache for repeated reads
- **Query limits**: Fetch only needed documents

### Strategies
1. **Limit real-time listeners**: Only queue collection
2. **Pagination prep**: Structure allows future cursor-based pagination
3. **Index optimization**: Create indexes for filtered queries
4. **Cache-first reads**: Use cached data when appropriate

---

## Summary of Key Decisions

| Area | Decision | Key Benefit |
|------|----------|-------------|
| SDK | Firebase v10+ Modular | Tree-shaking, smaller bundles |
| Auth | Email/Password + Custom Claims | Secure role-based access |
| Data Model | Tenant-prefixed subcollections | Natural isolation |
| Real-time | onSnapshot for queue only | Cost-effective sync |
| Offline | Enable persistence | 30s disconnection tolerance |
| Security | Custom claims + rules | Server-side enforcement |
| State | React Context + Hooks | Minimal refactoring |
| Migration | One-time script | Zero data loss |
| Testing | Firebase Emulator Suite | Free local testing |
