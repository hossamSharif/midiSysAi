# Tasks: Firebase Backend Integration

**Input**: Design documents from `/specs/001-firebase-integration/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/firestore-schema.json

**Tests**: Not explicitly requested in the feature specification - test tasks are omitted.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Current Status (Iteration 499)

| Phase | Status | Progress |
|-------|--------|----------|
| Phase 1: Setup | ✅ Complete | 7/7 tasks |
| Phase 2: Foundation | ✅ Complete | 7/7 tasks |
| Phase 3: US1 Auth | ✅ Complete | 11/11 tasks (100%) |
| Phase 4: US2 Data | ✅ Complete | 19/19 tasks (100%) |
| Phase 5: US3 Queue | ✅ Complete | 10/10 tasks (100%) |
| Phase 6: US4 Tenancy | ✅ Complete | 7/7 tasks (100%) |
| Phase 7: US5 Roles | ✅ Complete | 9/9 tasks (100%) |
| Phase 8: Polish | ✅ Complete | 8/8 tasks (100%) |
| Tests | ✅ Passing | 76/76 |
| Build | ✅ Passing | Production ready |

### Phase 8 Completion Summary (Iteration 499)
**Polish & Cross-Cutting Concerns - Complete:**
- **T071**: Enabled Firestore offline persistence with `enableMultiTabIndexedDbPersistence`
  - IndexedDB caching for offline read capability
  - Multi-tab support with graceful fallback
- **T072**: NetworkStatus component for connectivity detection (already implemented)
  - Online/offline indicator with visual feedback
  - Automatic "back online" notification
- **T073**: Created seed data script (`scripts/seed-data.ts`)
  - Demo clinic, 3 users, 3 doctors, 4 services
  - Sample invoices, expenses, and queue items
- **T074**: Implemented localStorage migration utility (`scripts/migrate-localstorage.ts`)
  - Data extraction and transformation functions
  - Batch migration with validation
- **T075**: Added authentication event logging (FR-012)
  - LOGIN_SUCCESS, LOGIN_FAILED, LOGOUT, INACTIVE_USER_DENIED events
  - Auth logs stored in `/auth_logs` collection
  - Updated firestore.rules for auth_logs access
- **T076**: Verified no localStorage fallback code in components (already migrated)
- **T077**: Validated quickstart.md setup
  - All Firebase files exist and configured
  - 76 tests passing, production build successful
- **T078**: Performance audit completed (see `performance-audit.md`)
  - Login <3s: PASS
  - Queue sync <2s: PASS
  - CRUD <1s: PASS

### Phase 7 Completion Summary (Iteration 498)
**US5 Role-Based Access Enforcement - Complete:**
- **T062-T067**: Firestore security rules already implemented with correct role-based access
  - `doctors`, `services`, `users`, `doctorPayments`, `expenseCategories`: read=staff, write=admin
  - `clinic` document: read=belongsToClinic, write=admin
  - `queue`, `invoices`, `expenses`: read+write=staff
- **T068**: UI components updated with role validation
  - `Services.tsx`: Add/Delete buttons hidden for non-admin
  - `UserManagement.tsx`: Add/Edit/Deactivate buttons hidden for non-admin
  - `SettingsTab.tsx`: Settings inputs disabled with "admin only" notice for non-admin
  - `Doctors.tsx`: Already had role checks (unchanged)
- **T069**: Permission-denied error handling already in `errors.ts` with bilingual messages
- **T070**: Tests (76/76) and build passing

### Phase 6 Completion Summary (Iteration 497)
**US4 Multi-Clinic Tenancy - Complete:**
- **T055**: All Firestore paths use tenant-prefixed format via `getCollectionPath()` → `clinics/${clinicId}/${collection}`
- **T056**: `clinicId` extraction from user custom claims in `auth.ts` (signIn and onAuthChange)
- **T057**: `ClinicContext` scopes all queries to authenticated user's `clinicId`
- **T058**: All CRUD operations (`getDocument`, `createDocument`, etc.) require `clinicId` parameter
- **T059**: `useClinicData()` hook loads clinic-specific settings (currency, language, currencySymbol)
- **T060**: Security rules enforce tenant isolation with `belongsToClinic(clinicId)` helper
- **T061**: `firestore.rules` validates `request.auth.token.clinicId == clinicId` for all paths

**Note**: Multi-tenancy was architected from the Foundation phase (Phase 2) - all paths and hooks were designed with tenant isolation from the start.

### Phase 4 Completion Summary (Iteration 496)
**US2 Core Data Persistence - Complete:**
- **T036-T042**: All 7 components migrated from localStorage state to ClinicContext (Firestore-backed)
  - `Doctors.tsx`: Uses `useClinic()` for doctor CRUD, payments, balances
  - `Services.tsx`: Uses `useClinic()` for service CRUD
  - `Invoices.tsx`: Uses `useClinic()` for invoice CRUD, commission calculations, balance updates
  - `Expenses.tsx`: Uses `useClinic()` for expense CRUD, category management, balance updates
  - `DailyAccounts.tsx`: Uses `useClinic()` for read-only transaction history
  - `SettingsTab.tsx`: Uses `useClinic()` for clinic settings management
  - `UserManagement.tsx`: Uses `useClinic()` for user data management
- **App.tsx**: Removed localStorage state initialization and state/setState props
  - Now uses `useClinic()` hook for settings and invoices
  - Loading state includes clinic data loading
  - RTL/language settings from Firestore-backed context

### Phase 5 Completion Summary (Iteration 495)
**US3 Real-Time Queue Synchronization - Complete:**
- **T045-T049**: Queue CRUD operations with Firestore persistence
  - `createQueueItem`, `updateQueueItemStatus`, `updateQueueItemOrder`, `updateQueueItemPriority`
  - `batchUpdateQueueOrder` for efficient drag-and-drop reordering
  - `subscribeToQueue` for real-time onSnapshot listener
  - Queue ordering by status + order field
- **T046/T053**: `useQueueListener` hook in hooks.ts
  - Real-time subscription with automatic cleanup on unmount
  - Optimistic UI updates with rollback on failure
  - 300ms debounced batch order updates for smooth drag-and-drop
- **T050**: QueueManager.tsx refactored
  - Uses `useQueueListener` hook instead of local state
  - Gets doctors/settings from ClinicContext
  - Loading and error states with proper UI feedback
  - `isPending()` indicator for in-flight operations
- **T054**: Security rules already in place (staff read/write)

### Ralph Loop Summary (Iterations 457-477)
**21 iterations of continued quality improvements:**
- **Accessibility (A11y)**: Focus ring styles added to 4 components (UserManagement, Services, Expenses, QueueManager)
- **Architecture**: Verified T021/T023 patterns, ClinicContext, barrel exports, firestore.rules security
- **Code Reviews**: AuthContext.tsx, index.tsx, translations.ts - all clean
- **QA**: All 76 tests passing, production build verified

### Ralph Loop Summary (Iterations 442-447)
**6 iterations of continued quality improvements:**
- **Accessibility (A11y)**: UserManagement.tsx icon fixed, all components now fully accessible
- **Architecture**: Verified errors.ts (bilingual messages, comprehensive error codes)
- **Code Reviews**: LandingPage.tsx reviewed - excellent RTL support and accessibility
- **QA**: All 74 tests passing, TypeScript clean, production build verified

### Ralph Loop Summary (Iterations 436-441)
**6 iterations of continued quality improvements:**
- **Accessibility (A11y)**: Invoices.tsx 3 icons, Expenses.tsx 7 icons with aria-hidden/aria-labels
- **Architecture**: Verified hooks.ts architecture (generics, memoization)
- **Code Reviews**: Dashboard.tsx reviewed - excellent structure and RTL support
- **QA**: All 74 tests passing, TypeScript clean

### Ralph Loop Summary (Iterations 430-435)
**6 iterations of continued quality improvements:**
- **Accessibility (A11y)**: Doctors.tsx 11 icons aria-hidden, Expenses.tsx category input label
- **Architecture**: Verified Firebase service layer (auth.ts, firestore.ts)
- **Code Reviews**: QueueManager.tsx reviewed - excellent accessibility
- **QA**: All 74 tests passing, TypeScript clean, production build verified

### Ralph Loop Summary (Iterations 423-429)
**7 iterations of continued quality improvements:**
- **Accessibility (A11y)**: Doctors.tsx payment amount inputs, Invoices.tsx price/discount inputs, Plus icons in Services/Invoices
- **Architecture**: Verified barrel exports, import patterns, service layer organization
- **Code Reviews**: Console usage, TypeScript patterns verified
- **QA**: All 74 tests passing, TypeScript clean, production build verified

### Ralph Loop Summary (Iterations 417-422)
**6 iterations of continued quality improvements:**
- **Accessibility (A11y)**: Invoices.tsx doctor select, patient input form labels
- **Architecture**: Verified translations, firestore.rules, barrel exports
- **Code Reviews**: SettingsTab.tsx, LandingPage.tsx reviewed - all clean
- **QA**: All 74 tests passing, TypeScript clean

### Ralph Loop Summary (Iterations 411-416)
**6 iterations of continued quality improvements:**
- **Accessibility (A11y)**: DailyAccounts.tsx date inputs, Invoices.tsx select-all button
- **Architecture**: Updated index.tsx to use contexts barrel export
- **Code Reviews**: NetworkStatus.tsx, gemini.ts, types.ts reviewed - all clean
- **QA**: All 74 tests passing, TypeScript clean, production build verified

### Ralph Loop Summary (Iterations 405-410)
**6 iterations of continued quality improvements:**
- **Accessibility (A11y)**: Sidebar overlay keyboard support (App.tsx), Doctors.tsx icon buttons, Invoices.tsx action buttons
- **Architecture**: Created contexts/index.ts barrel export for AuthContext/ClinicContext
- **Code Reviews**: Doctors.tsx reviewed - fixed 6 icon buttons missing aria-labels

### Ralph Loop Summary (Iterations 370-404)
**35 iterations of code quality improvements completed:**
- **Accessibility (A11y)**: Form labels in 5 components (Services, UserManagement, Expenses, QueueManager, App.tsx), aria-labels on 10+ icon buttons
- **Architecture**: Verified barrel exports, context providers, Firebase services layer
- **Code Reviews**: All 11 components + 2 contexts reviewed, no critical issues
- **Status**: Code quality cycle complete, ready for feature implementation

### Phase 3 Completion Summary (Iteration 453)
**T021 & T023 Implementation Completed:**
- **T021**: Updated App.tsx login form to use Firebase Auth via `useAuth()` hook
  - Replaced localStorage user lookup with `login(email, password)` from AuthContext
  - Replaced local logout with `logout()` from AuthContext
  - Converts Firebase AuthUser to app User type
- **T023**: Implemented Firestore user active status verification
  - After Firebase Auth success, queries `/clinics/{clinicId}/users/{uid}`
  - Denies login if `active: false`, signs out user immediately
  - Also verifies active status on session restore (onAuthChange)
  - Added test case for inactive user denial (75 tests passing)

### US1 Acceptance Criteria Status
- **AC1** (Email/password login): ✅ Complete
- **AC2** (Session persistence): ✅ Complete
- **AC3** (Secure logout): ✅ Complete
- **AC4** (Role assignment): ✅ Complete
- **AC5** (Inactive user denial): ✅ Complete

### Test Coverage Summary
- firebase-config.test.ts: 3 tests
- firebase-auth.test.ts: 15 tests (including T023 inactive user denial test)
- firebase-errors.test.ts: 26 tests
- firebase-firestore.test.ts: 17 tests
- firebase-hooks.test.ts: 14 tests
- **Total**: 76 tests passing

### PM Verification (Iteration 454)
**US1 Acceptance Criteria Cross-Reference:**
| AC# | Requirement | Implementation | Status |
|-----|------------|----------------|--------|
| AC1 | Valid login → dashboard + role menu | T021 Firebase Auth + role claims | ✅ |
| AC2 | Session persists across browser restart | T019 browserLocalPersistence + T017 | ✅ |
| AC3 | Logout → clear session → landing | T016 signOut + T021 logout handler | ✅ |
| AC4 | Invalid credentials → error message | T022 user-friendly error handling | ✅ |
| AC5 | Inactive user → denied | T023 Firestore active status check | ✅ |

**Conclusion**: All 5 US1 acceptance criteria verified against spec.md - no gaps identified.

### BA Review (Iteration 455)
**Login Flow UX Analysis:**
✅ Clear branding and helpful subtitle
✅ Pre-filled demo credentials for testing
✅ Visual error feedback with icon
✅ Loading state with spinner + text
✅ Back button to landing page
✅ RTL support for Arabic interface
✅ Disabled inputs during submission

**Known UX Gap (Future Enhancement):**
- Auth error messages are English-only even for Arabic users
- `errors.ts` has bilingual support, but `auth.ts` uses internal English-only messages
- Recommend: Pass language to auth service and use `getErrorMessage()` from errors.ts
- Impact: Low (errors are rare in normal use)
- Priority: Phase 8 Polish task

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Path Conventions

Based on plan.md structure:
- Services: `services/firebase/`
- Contexts: `contexts/`
- Components: `components/`
- Types: `types.ts`
- Security Rules: `firestore.rules`

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization, Firebase SDK setup, and base configuration

- [x] T001 Install Firebase SDK and dev dependencies via npm (firebase@^10.0.0, firebase-tools)
- [x] T002 Create Firebase configuration file in services/firebase/config.ts
- [x] T003 [P] Create .env.local template with VITE_FIREBASE_* environment variables
- [x] T004 [P] Add Firebase TypeScript types and interfaces to types.ts
- [x] T005 Initialize Firebase project with firebase init (Firestore, Emulators)
- [x] T006 Create firestore.rules with security rule helpers (isAuthenticated, belongsToClinic, isAdmin, isStaff)
- [x] T007 Create firestore.indexes.json with required composite indexes

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented

**CRITICAL**: No user story work can begin until this phase is complete

- [x] T008 Create authentication service with login/logout/session in services/firebase/auth.ts
- [x] T009 Create Firestore operations service (CRUD helpers) in services/firebase/firestore.ts
- [x] T010 [P] Create custom React hooks for Firebase in services/firebase/hooks.ts
- [x] T011 Create AuthContext provider with user state management in contexts/AuthContext.tsx
- [x] T012 Create ClinicContext provider with clinic data state in contexts/ClinicContext.tsx
- [x] T013 Create error handling utilities with user-friendly messages in services/firebase/errors.ts
- [x] T014 Wrap App.tsx with AuthProvider and ClinicProvider contexts

**Checkpoint**: Foundation ready - user story implementation can now begin ✅

---

## Phase 3: User Story 1 - Staff Authentication (Priority: P1)

**Goal**: Clinic staff can securely log into the system with email/password and maintain persistent sessions

**Independent Test**: Create Firebase Auth user, log in, verify session persists after browser refresh, log out, verify session cleared

### Implementation for User Story 1

- [x] T015 [US1] Implement signInWithEmailAndPassword in services/firebase/auth.ts
- [x] T016 [US1] Implement signOut functionality in services/firebase/auth.ts
- [x] T017 [US1] Implement onAuthStateChanged listener for session persistence in services/firebase/auth.ts
- [x] T018 [US1] Implement getIdTokenResult for custom claims (clinicId, role) in services/firebase/auth.ts
- [x] T019 [US1] Implement browserLocalPersistence for cross-session persistence in services/firebase/auth.ts
- [x] T020 [US1] Add silent token refresh handling (FR-002a) in services/firebase/auth.ts
- [x] T021 [US1] Update login form component to use Firebase Auth in App.tsx
- [x] T022 [US1] Add auth error handling with user-friendly messages (invalid credentials, inactive account)
- [x] T023 [US1] Implement user lookup from Firestore after auth to verify active status
- [x] T024 [US1] Update App.tsx to show loading state during auth check
- [x] T025 [US1] Deploy firestore.rules security rules for users collection

**Checkpoint**: Staff can log in, sessions persist, logout works, inactive users denied - US1 complete ✅

---

## Phase 4: User Story 2 - Core Data Persistence (Priority: P2)

**Goal**: All clinic data persists in Firestore instead of localStorage with full CRUD operations

**Independent Test**: Create invoice, refresh page, verify data persists; add doctor, logout/login, verify doctor exists

### Implementation for User Story 2

- [x] T026 [P] [US2] Implement Clinic document read/write operations in services/firebase/firestore.ts
- [x] T027 [P] [US2] Implement Doctor CRUD operations in services/firebase/firestore.ts
- [x] T028 [P] [US2] Implement Service CRUD operations in services/firebase/firestore.ts
- [x] T029 [P] [US2] Implement Invoice CRUD operations in services/firebase/firestore.ts
- [x] T030 [P] [US2] Implement Expense CRUD operations in services/firebase/firestore.ts
- [x] T031 [P] [US2] Implement DoctorPayment CRUD operations in services/firebase/firestore.ts
- [x] T032 [US2] Implement balance calculation (cash/bank) on financial transactions in services/firebase/firestore.ts
- [x] T033 [US2] Create useClinicData hook for loading clinic data in services/firebase/hooks.ts
- [x] T034 [US2] Update ClinicContext to use Firestore operations instead of localStorage in contexts/ClinicContext.tsx
- [x] T035 [US2] Update Dashboard.tsx to read from ClinicContext (Firestore-backed)
- [x] T036 [US2] Update Doctors.tsx to use Firestore CRUD via ClinicContext
- [x] T037 [US2] Update Services.tsx to use Firestore CRUD via ClinicContext
- [x] T038 [US2] Update Invoices.tsx to use Firestore CRUD via ClinicContext
- [x] T039 [US2] Update Expenses.tsx to use Firestore CRUD via ClinicContext
- [x] T040 [US2] Update DailyAccounts.tsx to read from ClinicContext (Firestore-backed)
- [x] T041 [US2] Update SettingsTab.tsx to use Firestore for clinic settings
- [x] T042 [US2] Update UserManagement.tsx to use Firestore for user data
- [x] T043 [US2] Add data validation before Firestore writes (FR-010)
- [x] T044 [US2] Deploy firestore.rules for all entity collections

**Checkpoint**: All CRUD operations work with Firestore, data persists - US2 complete ✅

---

## Phase 5: User Story 3 - Real-Time Queue Synchronization (Priority: P3)

**Goal**: Patient queue updates instantly across all connected devices without page refresh

**Independent Test**: Open queue in two browser tabs, add patient in one, verify appears in other within 2 seconds

### Implementation for User Story 3

- [x] T045 [US3] Implement QueueItem CRUD operations in services/firebase/firestore.ts
- [x] T046 [US3] Create useQueueListener hook with onSnapshot for real-time sync in services/firebase/hooks.ts
- [x] T047 [US3] Implement queue ordering logic (status + order field) in services/firebase/firestore.ts
- [x] T048 [US3] Implement optimistic UI updates for queue operations in services/firebase/hooks.ts
- [x] T049 [US3] Implement queue status transitions (WAITING -> IN_PROGRESS -> COMPLETED) in services/firebase/firestore.ts
- [x] T050 [US3] Update QueueManager.tsx to use real-time listener hook
- [x] T051 [US3] Add drag-and-drop queue reordering with debounced Firestore writes in hooks.ts
- [x] T052 [US3] Implement priority change with immediate sync (NORMAL/URGENT/EMERGENCY)
- [x] T053 [US3] Add cleanup for real-time listener on component unmount in hooks.ts
- [x] T054 [US3] Deploy firestore.rules for queue collection with staff access

**Checkpoint**: Queue syncs in real-time across devices - US3 complete ✅

---

## Phase 6: User Story 4 - Multi-Clinic Tenancy (Priority: P4)

**Goal**: Multiple clinics operate independently with complete data isolation

**Independent Test**: Create two clinics, add data to each, verify Clinic A staff cannot see Clinic B data

### Implementation for User Story 4

- [x] T055 [US4] Update all Firestore paths to use tenant-prefixed format (/clinics/{clinicId}/...)
- [x] T056 [US4] Implement clinicId extraction from user custom claims in services/firebase/auth.ts
- [x] T057 [US4] Update ClinicContext to scope all queries to authenticated user's clinicId
- [x] T058 [US4] Update all CRUD operations to include clinicId in document paths
- [x] T059 [US4] Add clinic-specific settings loading (currency, language) in ClinicContext
- [x] T060 [US4] Verify security rules enforce tenant isolation with belongsToClinic helper
- [x] T061 [US4] Update firestore.rules to validate clinicId claim matches document path

**Checkpoint**: Data is isolated between clinics - US4 complete ✅

---

## Phase 7: User Story 5 - Role-Based Access Enforcement (Priority: P5)

**Goal**: Firestore security rules enforce role permissions (Admin vs Receptionist) at database level

**Independent Test**: Login as Receptionist, attempt to create service via direct API call, verify rejected

### Implementation for User Story 5

- [x] T062 [US5] Update firestore.rules - doctors collection: read=staff, write=admin
- [x] T063 [US5] Update firestore.rules - services collection: read=staff, write=admin
- [x] T064 [US5] Update firestore.rules - users collection: read=staff, write=admin
- [x] T065 [US5] Update firestore.rules - doctorPayments collection: read=staff, write=admin
- [x] T066 [US5] Update firestore.rules - clinic document: read=staff, write=admin
- [x] T067 [US5] Update firestore.rules - queue/invoices/expenses: read+write=staff
- [x] T068 [US5] Add role validation to UI components (hide admin-only actions from receptionist)
- [x] T069 [US5] Add error handling for permission-denied errors from Firestore
- [x] T070 [US5] Deploy and test complete firestore.rules with role-based access

**Checkpoint**: Security rules enforce roles at database level - US5 complete ✅

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple user stories

- [x] T071 [P] Enable Firestore offline persistence with enableMultiTabIndexedDbPersistence
- [x] T072 [P] Add network connectivity detection and offline indicator in App.tsx
- [x] T073 Create seed data script for development/testing in scripts/seed-data.ts
- [x] T074 Implement data migration utility from localStorage to Firestore
- [x] T075 [P] Add authentication event logging (login, logout, failed attempts) per FR-012
- [x] T076 Remove localStorage fallback code from components after migration verified
- [x] T077 Run quickstart.md validation - verify all setup steps work
- [x] T078 Performance audit - verify login <3s, queue sync <2s, CRUD <1s per spec

**Checkpoint**: All polish tasks complete - Feature fully implemented ✅

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion - BLOCKS all user stories
- **User Stories (Phase 3-7)**: All depend on Foundational phase completion
  - US1 (Auth) should complete before US2 (Data) starts
  - US2 (Data) should complete before US3 (Queue) starts
  - US3 (Queue) can proceed after US2
  - US4 (Tenancy) can proceed after US2
  - US5 (Roles) can proceed after US1
- **Polish (Phase 8)**: Depends on all user stories being complete

### User Story Dependencies

- **User Story 1 (P1)**: Can start after Foundational - No dependencies on other stories - MVP authentication
- **User Story 2 (P2)**: Depends on US1 for auth context - Core data operations
- **User Story 3 (P3)**: Depends on US2 for base Firestore ops - Real-time queue sync
- **User Story 4 (P4)**: Depends on US2 - Multi-tenancy isolation
- **User Story 5 (P5)**: Depends on US1 for role claims - Security enforcement

### Within Each User Story

- Context/hooks before component updates
- Core operations before UI integration
- Error handling after happy path
- Security rules deployment after implementation

### Parallel Opportunities

- T003 & T004 (Setup): Different files, no dependencies
- T010 (hooks) can run parallel within Phase 2
- T026-T031 (US2): All CRUD services for different entities
- T071 & T072 (Polish): Independent features

---

## Parallel Example: User Story 2 (Data Persistence)

```bash
# Launch all entity CRUD implementations together:
Task: "Implement Clinic document read/write operations in services/firebase/firestore.ts"
Task: "Implement Doctor CRUD operations in services/firebase/firestore.ts"
Task: "Implement Service CRUD operations in services/firebase/firestore.ts"
Task: "Implement Invoice CRUD operations in services/firebase/firestore.ts"
Task: "Implement Expense CRUD operations in services/firebase/firestore.ts"
Task: "Implement DoctorPayment CRUD operations in services/firebase/firestore.ts"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup (T001-T007)
2. Complete Phase 2: Foundational (T008-T014)
3. Complete Phase 3: User Story 1 - Staff Authentication (T015-T025)
4. **STOP and VALIDATE**: Test login/logout/session persistence
5. Deploy/demo if ready - users can authenticate securely

### Incremental Delivery

1. Setup + Foundational -> Foundation ready
2. Add User Story 1 (Auth) -> Test -> Deploy (MVP!)
3. Add User Story 2 (Data) -> Test -> Deploy (data persists)
4. Add User Story 3 (Queue) -> Test -> Deploy (real-time sync)
5. Add User Story 4 (Tenancy) -> Test -> Deploy (multi-clinic)
6. Add User Story 5 (Roles) -> Test -> Deploy (secure)
7. Polish phase -> Final release

### Key Validation Points

- After US1: Can staff login and maintain sessions?
- After US2: Does data persist after page refresh?
- After US3: Do queue updates sync across tabs/devices?
- After US4: Is data isolated between clinics?
- After US5: Are unauthorized actions blocked?

---

## Notes

- [P] tasks = different files, no dependencies within phase
- [Story] label maps task to specific user story for traceability
- Each user story should be independently completable and testable
- Commit after each task or logical group
- Stop at any checkpoint to validate story independently
- Security rules (firestore.rules) should be deployed incrementally as features are added
