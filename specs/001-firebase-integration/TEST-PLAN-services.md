# TEST-PLAN: Firebase Services

**Feature Branch**: `001-firebase-integration`
**Generated**: 2026-01-15
**Scope**: Firebase service layer testing (`services/firebase/`)

## Test Summary

| Category | Total Tests | Status |
|----------|-------------|--------|
| Unit Tests (Existing) | 76 | PASS |
| Service Integration | 15 | PENDING |
| Total | 91 | - |

---

## PHASE 1: Existing Unit Test Verification

### SVC-UNIT-1: Verify All Unit Tests Pass
- [ ] Run `npm test` and verify 76/76 tests pass
- Expected: All tests green

---

## PHASE 2: Config Service Tests (`config.ts`)

### SVC-CFG-1: Firebase Initialization
- [ ] Verify Firebase app initializes with env variables
- Expected: `initializeApp` called with VITE_FIREBASE_* config
- Spec: FR-001

### SVC-CFG-2: Offline Persistence
- [ ] Verify `enableMultiTabIndexedDbPersistence` is called
- Expected: IndexedDB persistence enabled for offline reads
- Spec: FR-011, T071

### SVC-CFG-3: Emulator Connection (Dev)
- [ ] When VITE_USE_EMULATORS=true, connects to local emulators
- Expected: Auth on localhost:9099, Firestore on localhost:8080

**--- HARD STOP: Verify Phase 2 Complete ---**

---

## PHASE 3: Auth Service Tests (`auth.ts`)

### SVC-AUTH-1: Sign In Success
- [ ] `signIn()` returns success with valid credentials
- Expected: `AuthResult.success = true`, user has uid, email, clinicId, role
- Spec: FR-001, AC1

### SVC-AUTH-2: Sign In Persistence
- [ ] `signIn()` sets browserLocalPersistence
- Expected: Session persists across browser restart
- Spec: FR-002, AC2

### SVC-AUTH-3: Sign In Invalid Credentials
- [ ] `signIn()` returns error with wrong password
- Expected: `AuthResult.success = false`, error message displayed
- Spec: AC4

### SVC-AUTH-4: Sign In Inactive User Denied
- [ ] `signIn()` denies access when Firestore user has `active: false`
- Expected: User signed out, error "This account has been disabled."
- Spec: AC5, T023

### SVC-AUTH-5: Sign Out
- [ ] `signOut()` clears session
- Expected: Session cleared, user redirected to landing
- Spec: AC3

### SVC-AUTH-6: Auth State Change Listener
- [ ] `onAuthChange()` triggers callback on login/logout
- Expected: Callback receives AuthUser on login, null on logout
- Spec: FR-002

### SVC-AUTH-7: Silent Token Refresh
- [ ] Token refreshes automatically before expiry
- Expected: User continues working without interruption
- Spec: FR-002a, T020

### SVC-AUTH-8: Auth Event Logging
- [ ] Login/logout events logged to `auth_logs` collection
- Expected: LOGIN_SUCCESS, LOGIN_FAILED, LOGOUT, INACTIVE_USER_DENIED events
- Spec: FR-012, T075

### SVC-AUTH-9: Arabic Error Messages
- [ ] `getAuthErrorMessageArabic()` returns Arabic messages
- Expected: All error codes have Arabic translations

**--- HARD STOP: Verify Phase 3 Complete ---**

---

## PHASE 4: Error Handling Tests (`errors.ts`)

### SVC-ERR-1: Bilingual Error Messages
- [ ] `getErrorMessage()` returns English by default
- [ ] `getErrorMessage()` returns Arabic when specified
- Expected: Messages in both languages for all error codes
- Spec: FR-014, FR-009

### SVC-ERR-2: Parse Firebase Error
- [ ] `parseFirebaseError()` extracts code and returns user-friendly message
- Expected: AppError with code, message, originalError

### SVC-ERR-3: Network Error Detection
- [ ] `isNetworkError()` identifies network errors
- Expected: true for `auth/network-request-failed`, `unavailable`

### SVC-ERR-4: Permission Error Detection
- [ ] `isPermissionError()` identifies permission errors
- Expected: true for `permission-denied`

**--- HARD STOP: Verify Phase 4 Complete ---**

---

## PHASE 5: Firestore Service Tests (`firestore.ts`)

### SVC-FS-1: Collection Path Generation
- [ ] `getCollectionPath()` returns tenant-prefixed path
- Expected: `clinics/{clinicId}/{collection}`
- Spec: FR-004, T055

### SVC-FS-2: Get Document
- [ ] `getDocument()` retrieves single document by ID
- Expected: Returns document data with id field
- Spec: FR-003

### SVC-FS-3: Get Documents
- [ ] `getDocuments()` retrieves all documents in collection
- Expected: Returns array of documents with id fields

### SVC-FS-4: Create Document
- [ ] `createDocument()` creates new document with auto-ID
- Expected: Returns created document with id, createdAt, updatedAt

### SVC-FS-5: Update Document
- [ ] `updateDocument()` updates existing document
- Expected: Document updated, updatedAt timestamp refreshed

### SVC-FS-6: Delete Document
- [ ] `deleteDocument()` removes document
- Expected: Document deleted successfully

### SVC-FS-7: Real-Time Collection Subscription
- [ ] `subscribeToCollection()` receives real-time updates
- Expected: Callback triggered on document changes
- Spec: FR-005

### SVC-FS-8: Invoice with Balance Update
- [ ] `createInvoiceWithBalanceUpdate()` atomic operation
- Expected: Invoice created, doctor earnings updated, clinic balance updated
- Spec: FR-008, T029, T032

### SVC-FS-9: Expense with Balance Update
- [ ] `createExpenseWithBalanceUpdate()` atomic operation
- Expected: Expense created, clinic balance deducted (if approved)
- Spec: T030, T032

### SVC-FS-10: Doctor Payment with Balance Update
- [ ] `createDoctorPaymentWithBalanceUpdate()` atomic operation
- Expected: Payment created, doctor totalPaid updated, balance deducted
- Spec: T031, T032

### SVC-FS-11: Data Validation
- [ ] `validateDoctor()`, `validateService()`, `validateInvoice()`, `validateExpense()`
- Expected: Returns `{ valid: boolean, errors: string[] }`
- Spec: FR-010, T043

**--- HARD STOP: Verify Phase 5 Complete ---**

---

## PHASE 6: Queue Service Tests (`firestore.ts` queue operations)

### SVC-Q-1: Create Queue Item
- [ ] `createQueueItem()` creates new queue item with order
- Expected: QueueItem with auto-incremented order
- Spec: T045

### SVC-Q-2: Update Queue Status
- [ ] `updateQueueItemStatus()` updates status with timestamps
- Expected: IN_PROGRESS sets startTime, COMPLETED sets endTime
- Spec: T049

### SVC-Q-3: Update Queue Order
- [ ] `updateQueueItemOrder()` updates single item order
- Expected: Order field updated
- Spec: T047

### SVC-Q-4: Batch Update Queue Order
- [ ] `batchUpdateQueueOrder()` updates multiple items atomically
- Expected: All orders updated in single batch
- Spec: T047

### SVC-Q-5: Update Queue Priority
- [ ] `updateQueueItemPriority()` updates priority immediately
- Expected: Priority changed, other viewers see update
- Spec: T052

### SVC-Q-6: Real-Time Queue Subscription
- [ ] `subscribeToQueue()` provides real-time updates
- Expected: All changes sync within 2 seconds
- Spec: FR-005, SC-003

**--- HARD STOP: Verify Phase 6 Complete ---**

---

## PHASE 7: React Hooks Tests (`hooks.ts`)

### SVC-HK-1: useCollection Hook
- [ ] Fetches collection on mount
- [ ] Clears data on logout (clinicId undefined)
- Expected: Data cleared, no fetch when logged out

### SVC-HK-2: useDocument Hook
- [ ] Fetches single document
- [ ] Returns null when docId missing
- Expected: Document data or null

### SVC-HK-3: useRealtimeCollection Hook
- [ ] Subscribes to collection changes
- [ ] Unsubscribes on unmount
- Expected: Cleanup function called

### SVC-HK-4: useMutation Hook
- [ ] `create()` creates document
- [ ] `update()` updates document
- [ ] `remove()` deletes document
- Expected: CRUD operations succeed with clinicId

### SVC-HK-5: useClinicData Hook
- [ ] Loads clinic settings (language, currency)
- [ ] Provides balance updates
- Expected: Real-time clinic document subscription
- Spec: T033, T059

### SVC-HK-6: useQueueListener Hook
- [ ] Real-time queue subscription
- [ ] Optimistic UI updates
- [ ] Debounced reorder (300ms)
- Expected: Smooth drag-and-drop, instant visual feedback
- Spec: T046, T048, T051, T053

**--- HARD STOP: Verify Phase 7 Complete ---**

---

## PHASE 8: Barrel Export Tests (`index.ts`)

### SVC-BRL-1: All Exports Available
- [ ] Verify all functions exported from index.ts
- Expected: auth, firestore, hooks, errors all accessible
- Spec: Clean API surface

**--- HARD STOP: Verify Phase 8 Complete ---**

---

## Success Criteria

- [ ] All 76 existing unit tests pass
- [ ] All service functions tested for happy path
- [ ] All error paths have appropriate error messages
- [ ] Bilingual support verified (English + Arabic)
- [ ] Multi-tenant paths verified (`clinics/{clinicId}/...`)
- [ ] Real-time subscriptions properly clean up
- [ ] Atomic operations maintain data consistency

---

## Test Execution Notes

### Running Tests
```bash
# Run all tests
npm test

# Run specific test file
npm test -- firebase-auth.test.ts

# Run with coverage
npm test -- --coverage
```

### Test Accounts (from CLAUDE.md)
- Primary: hossamsharif1990@gmail.com / Hossam1990@
- Backup 1: halabija@gmail.com / Hossam1990@
- Backup 2: husameldeenh@gmail.com / Hossam1990@
