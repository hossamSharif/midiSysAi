# Feature Specification: Firebase Backend Integration

**Feature Branch**: `001-firebase-integration`
**Created**: 2026-01-12
**Status**: Draft
**Input**: User description: "Connect React Vite clinic management SaaS frontend to Firebase for authentication, database, and real-time sync to make the app fully functional"

## Clarifications

### Session 2026-01-12

- Q: When a user's authentication session expires while actively using the app, how should the system handle ongoing unsaved form data? → A: Silent token refresh with no interruption (user continues working seamlessly)
- Q: What status lifecycle should Invoices follow? → A: Single status only (all invoices are immediately final upon creation)
- Q: What Firebase pricing tier and quota constraints should the implementation target? → A: Blaze (Pay-as-you-go) from the start, no free tier constraints
- Q: What is the expected maximum data volume per clinic for pagination and query optimization? → A: Small scale (<1K records per entity); simple queries, no pagination needed
- Q: What is explicitly OUT of scope for this Firebase integration? → A: Exclude patient portal, reporting/analytics dashboards, and push notifications

## Out of Scope

The following features are explicitly excluded from this Firebase integration:

- **Patient Portal**: No patient-facing login, appointment booking, or patient self-service features
- **Reporting/Analytics Dashboards**: No advanced analytics, charts, or business intelligence features beyond existing daily accounts view
- **Push Notifications**: No Firebase Cloud Messaging, email notifications, or SMS alerts

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Staff Authentication (Priority: P1)

Clinic staff (Administrators and Receptionists) need to securely log into the system to access their role-appropriate features. Currently, authentication is performed against hardcoded localStorage data, which is insecure and not suitable for production.

**Why this priority**: Authentication is the foundational security layer that gates access to all other features. Without secure authentication, no other functionality can be safely used. This is the blocking dependency for all other user stories.

**Independent Test**: Can be fully tested by creating a Firebase project, configuring authentication, and verifying that users can register, log in, log out, and have their sessions persist across browser refreshes. Delivers immediate value by replacing insecure localStorage-based auth.

**Acceptance Scenarios**:

1. **Given** an existing staff member with valid credentials, **When** they enter their email and password on the login form, **Then** they are authenticated and redirected to the dashboard with their role-appropriate menu displayed.

2. **Given** a logged-in user, **When** they close the browser and reopen it, **Then** their session persists and they remain authenticated without needing to log in again.

3. **Given** a logged-in user, **When** they click the logout button, **Then** they are signed out, their session is cleared, and they are redirected to the landing page.

4. **Given** a user with invalid credentials, **When** they attempt to log in, **Then** they receive a clear error message indicating authentication failure, and no session is created.

5. **Given** an inactive user account (active: false), **When** they attempt to log in, **Then** authentication is denied with an appropriate message.

---

### User Story 2 - Core Data Persistence (Priority: P2)

All clinic operational data (patients in queue, invoices, expenses, doctor records, services, payments, settings) must be stored in a cloud database instead of browser localStorage. This ensures data is not lost when clearing browser data and enables future multi-device access.

**Why this priority**: Without persistent storage, the application cannot retain any operational data. This is the core infrastructure that enables all business functionality. Must be implemented after authentication to ensure data is properly secured.

**Independent Test**: Can be fully tested by performing CRUD operations on each entity type (create an invoice, add a patient to queue, record an expense, etc.) and verifying the data persists after page refresh and across different browser sessions. Delivers value by ensuring data durability.

**Acceptance Scenarios**:

1. **Given** a receptionist creates a new invoice, **When** the page is refreshed, **Then** the invoice appears in the invoices list with all its details intact.

2. **Given** an admin adds a new doctor with commission rate, **When** they log out and log back in, **Then** the doctor profile persists with correct earned/paid balances.

3. **Given** a receptionist adds a patient to the queue, **When** the browser is closed and reopened, **Then** the patient remains in the queue with correct wait time calculated from check-in time.

4. **Given** an admin approves an expense, **When** viewing daily accounts, **Then** the approved expense reflects in the cash/bank balance correctly.

5. **Given** clinic settings are changed (language, currency), **When** any staff member logs in, **Then** the settings are applied consistently.

---

### User Story 3 - Real-Time Queue Synchronization (Priority: P3)

The patient queue must update in real-time across all connected devices and browser tabs without manual refresh. When a receptionist adds a patient or a doctor marks a consultation complete, all viewing staff should see the change immediately.

**Why this priority**: Real-time sync is critical for queue management to avoid double-calling patients or missing updates. However, basic CRUD must work first (P2) before real-time features can be built on top.

**Independent Test**: Can be fully tested by opening the queue manager in two browser tabs/devices, performing queue operations in one, and observing instant updates in the other. Delivers value by enabling efficient multi-staff coordination.

**Acceptance Scenarios**:

1. **Given** two staff members viewing the queue on separate devices, **When** one adds a patient to the waiting list, **Then** the new patient appears on both screens within 2 seconds without page refresh.

2. **Given** a patient in "Waiting" status, **When** a doctor calls them (changes status to "In Progress"), **Then** all viewers see the status change and the patient moves to the active session area immediately.

3. **Given** a staff member reorders the queue by drag-and-drop, **When** they release the patient card, **Then** the new order reflects on all connected sessions.

4. **Given** a patient's priority is changed from "Normal" to "Emergency", **When** the change is saved, **Then** all viewers see the updated priority badge and any visual indicators (pulsing animation) immediately.

---

### User Story 4 - Multi-Clinic Tenancy (Priority: P4)

As a SaaS platform, the system must support multiple clinics operating independently. Each clinic's data (staff, patients, invoices, settings) must be completely isolated from other clinics. Staff can only access data belonging to their clinic.

**Why this priority**: Multi-tenancy transforms the app from a single-clinic tool to a scalable SaaS product. However, single-clinic functionality (P1-P3) must work correctly before adding tenant isolation complexity.

**Independent Test**: Can be fully tested by creating two test clinics, adding data to each, and verifying that staff from Clinic A cannot see or modify Clinic B's data. Delivers value by enabling the SaaS business model.

**Acceptance Scenarios**:

1. **Given** a staff member belonging to "Clinic A", **When** they log in and view invoices, **Then** they only see invoices created within "Clinic A".

2. **Given** two clinics in the system, **When** Clinic A creates a new doctor profile, **Then** that doctor does not appear in Clinic B's doctor list.

3. **Given** a staff member from Clinic A, **When** they attempt to access a Clinic B resource directly (e.g., via URL manipulation), **Then** access is denied with an appropriate error.

4. **Given** clinic-specific settings (currency, language), **When** Clinic A uses USD and Clinic B uses EUR, **Then** each clinic's interface displays their configured currency correctly.

---

### User Story 5 - Role-Based Access Enforcement (Priority: P5)

Access control must be enforced at the database level, not just the UI. Administrators should have full access while Receptionists have restricted access (cannot manage services, users, or settings). This ensures security even if someone inspects network requests.

**Why this priority**: While the UI already hides certain menu items from Receptionists, true security requires server-side enforcement. This builds on authentication (P1) and data storage (P2) to complete the security model.

**Independent Test**: Can be fully tested by logging in as a Receptionist and attempting to perform Admin-only operations via direct API/database calls. Delivers value by ensuring security cannot be bypassed through client manipulation.

**Acceptance Scenarios**:

1. **Given** a Receptionist user, **When** they attempt to create a new service directly in the database, **Then** the operation is rejected by security rules.

2. **Given** a Receptionist user, **When** they attempt to modify another user's profile, **Then** the operation fails with a permission error.

3. **Given** an Admin user, **When** they create, update, or delete any entity type, **Then** all operations succeed.

4. **Given** an unauthenticated request, **When** attempting to read or write any clinic data, **Then** the request is rejected entirely.

---

### Edge Cases

- What happens when a user's session token expires while they're actively using the app? Firebase Auth silently refreshes the token in the background; user continues working without interruption or awareness of the refresh.
- How does the system handle network disconnection during a data write operation? Operations should be queued and retried when connectivity returns.
- What happens if two users edit the same invoice simultaneously? Last-write-wins with conflict detection notification to users.
- How are orphaned records handled (e.g., invoice referencing a deleted doctor)? Soft-delete pattern with referential integrity checks.
- What happens when Firebase costs spike unexpectedly? Implementation targets Blaze (pay-as-you-go) tier; budget monitoring is recommended but not enforced at application level.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST authenticate users via Firebase Authentication using email/password provider
- **FR-002**: System MUST persist all user sessions and automatically restore them on app reload
- **FR-002a**: System MUST silently refresh authentication tokens before expiry without user interruption or data loss
- **FR-003**: System MUST store all clinic data in Firebase Firestore database
- **FR-004**: System MUST enforce data isolation between different clinic tenants
- **FR-005**: System MUST provide real-time synchronization for queue data across all connected clients
- **FR-006**: System MUST enforce role-based access control via Firestore security rules
- **FR-007**: System MUST maintain backward compatibility with existing data model structure (Users, Services, Doctors, Invoices, Expenses, DoctorPayments, Queue, Settings)
- **FR-008**: System MUST calculate and update cash/bank balances in real-time as financial transactions occur
- **FR-009**: System MUST support bilingual interface (English/Arabic) with RTL layout preservation
- **FR-010**: System MUST validate all data inputs before writing to database
- **FR-011**: System MUST provide offline capability for read operations when network is temporarily unavailable
- **FR-012**: System MUST log all authentication events (login, logout, failed attempts)
- **FR-013**: System MUST encrypt sensitive data fields in transit and at rest
- **FR-014**: System MUST provide error handling with user-friendly messages for all database operations
- **FR-015**: System MAY implement simple pagination if lists exceed display limits; small-scale data volume (<1K records per entity) assumed

### Key Entities

- **Clinic**: Represents a tenant organization; contains all clinic-specific data; key attributes: id, name, settings (currency, language), created timestamp
- **User**: Staff member belonging to a clinic; attributes: id, clinicId, email, name, role (ADMIN/RECEPTIONIST), active status; linked to Firebase Auth UID
- **QueueItem**: Patient in the waiting queue; attributes: id, clinicId, patientName, patientPhone, doctorId, status (WAITING/IN_PROGRESS/COMPLETED/CANCELLED), priority (NORMAL/URGENT/EMERGENCY), timestamps
- **Service**: Medical service offered by clinic; attributes: id, clinicId, name, description, price, optional linked doctorId
- **Doctor**: Medical professional with commission tracking; attributes: id, clinicId, name, specialization, commissionRate, totalEarned, totalPaid
- **Invoice**: Financial record for patient visit; attributes: id, clinicId, patientName, services array (with per-service discounts and doctor attribution), totals, payment method, timestamps; invoices are immediately final upon creation (no draft/pending workflow)
- **Expense**: Operational expense with approval workflow; attributes: id, clinicId, description, amount, category, approval status, payment method, timestamps
- **DoctorPayment**: Payout record to doctor; attributes: id, clinicId, doctorId, amount, payment method, optional linked invoiceId
- **ExpenseCategory**: User-defined expense categories per clinic

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Users can complete the login process in under 3 seconds from form submission to dashboard display
- **SC-002**: 100% of data operations (create, read, update, delete) succeed when user has appropriate permissions and network is available
- **SC-003**: Queue updates propagate to all connected clients within 2 seconds of the change being made
- **SC-004**: System supports at least 50 concurrent users per clinic without degradation
- **SC-005**: Application remains usable for read operations during network interruptions of up to 30 seconds
- **SC-006**: Zero unauthorized data access between different clinic tenants (verified via security audit)
- **SC-007**: All existing features (queue management, invoicing, doctor commissions, expenses, daily accounts) function identically to the localStorage version
- **SC-008**: Staff can switch between English and Arabic interfaces with full RTL support maintained
- **SC-009**: Data migration from localStorage to Firebase completes without data loss for existing users
- **SC-010**: Error messages display within 1 second of operation failure with actionable guidance
