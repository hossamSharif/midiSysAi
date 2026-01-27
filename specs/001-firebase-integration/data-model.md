# Data Model: Firebase Backend Integration

**Feature**: 001-firebase-integration
**Date**: 2026-01-12
**Source**: Existing `types.ts` + Feature Specification

## Overview

This document defines the Firestore data model for the clinic management SaaS. The model preserves backward compatibility with existing TypeScript interfaces while adding multi-tenancy support and Firebase-specific fields.

---

## Collection Hierarchy

```
firestore/
├── clinics/{clinicId}                    # Clinic metadata document
│   ├── users/{userId}                    # Staff accounts
│   ├── doctors/{doctorId}                # Medical professionals
│   ├── services/{serviceId}              # Billable services
│   ├── invoices/{invoiceId}              # Financial records
│   ├── expenses/{expenseId}              # Operational costs
│   ├── doctorPayments/{paymentId}        # Commission payouts
│   └── queue/{queueItemId}               # Patient queue (real-time)
```

---

## Entity Definitions

### 1. Clinic (Root Document)

**Path**: `/clinics/{clinicId}`

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `id` | `string` | Yes | Firestore document ID |
| `name` | `string` | Yes | Clinic display name |
| `currency` | `string` | Yes | Currency code (e.g., "USD", "SAR") |
| `currencySymbol` | `string` | Yes | Display symbol (e.g., "$", "ر.س") |
| `language` | `'en' \| 'ar'` | Yes | Default interface language |
| `expenseCategories` | `string[]` | Yes | User-defined expense categories |
| `balanceCash` | `number` | Yes | Current cash balance |
| `balanceBank` | `number` | Yes | Current bank balance |
| `createdAt` | `Timestamp` | Yes | Clinic creation date |
| `updatedAt` | `Timestamp` | Yes | Last modification date |

**Validation Rules**:
- `name`: 1-100 characters
- `currency`: Valid ISO 4217 currency code
- `language`: Must be 'en' or 'ar'
- `balanceCash`, `balanceBank`: Non-negative numbers

**TypeScript Interface**:
```typescript
interface Clinic {
  id: string;
  name: string;
  currency: string;
  currencySymbol: string;
  language: 'en' | 'ar';
  expenseCategories: string[];
  balanceCash: number;
  balanceBank: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
```

---

### 2. User (Staff Account)

**Path**: `/clinics/{clinicId}/users/{userId}`

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `id` | `string` | Yes | Firestore document ID (matches Firebase Auth UID) |
| `authUid` | `string` | Yes | Firebase Authentication UID |
| `email` | `string` | Yes | Login email address |
| `name` | `string` | Yes | Display name |
| `role` | `'ADMIN' \| 'RECEPTIONIST'` | Yes | Access role |
| `active` | `boolean` | Yes | Account enabled status |
| `permissions` | `object` | No | Granular access permissions (RECEPTIONIST only) |
| `permissions.dashboard` | `boolean` | No | Access to dashboard tab |
| `permissions.dailyAccounts` | `boolean` | No | Access to daily accounts tab |
| `permissions.doctors` | `boolean` | No | Access to doctors tab |
| `permissions.expenses` | `boolean` | No | Access to expenses tab |
| `permissions.services` | `boolean` | No | Access to services tab |
| `permissions.users` | `boolean` | No | Access to staff management tab |
| `permissions.settings` | `boolean` | No | Access to settings tab |
| `createdAt` | `Timestamp` | Yes | Account creation date |
| `updatedAt` | `Timestamp` | Yes | Last modification date |

**Note**: Password is NOT stored in Firestore. Firebase Auth handles authentication.

**Validation Rules**:
- `email`: Valid email format, unique within clinic
- `name`: 1-100 characters
- `role`: Must be 'ADMIN' or 'RECEPTIONIST'
- `permissions`: Only applies to RECEPTIONIST role; ADMIN always has full access

**Default Permissions for RECEPTIONIST**:
- Queue (Waiting List): Always accessible
- Invoices: Always accessible
- All other tabs: Controlled by admin via `permissions` object

**State Transitions**:
- `active: true` → `active: false` (Deactivation - blocks login)
- `active: false` → `active: true` (Reactivation)
- Admin can grant/revoke individual permissions for RECEPTIONIST users

**TypeScript Interface**:
```typescript
interface FirestoreUser {
  id: string;
  authUid: string;
  email: string;
  name: string;
  role: UserRole;
  active: boolean;
  permissions?: {
    dashboard?: boolean;
    dailyAccounts?: boolean;
    doctors?: boolean;
    expenses?: boolean;
    services?: boolean;
    users?: boolean;
    settings?: boolean;
  };
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
```

---

### 3. Doctor (Medical Professional)

**Path**: `/clinics/{clinicId}/doctors/{doctorId}`

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `id` | `string` | Yes | Firestore document ID |
| `name` | `string` | Yes | Doctor's full name |
| `specialization` | `string` | Yes | Medical specialty |
| `commissionRate` | `number` | Yes | Commission percentage (0-100) |
| `totalEarned` | `number` | Yes | Cumulative earnings from invoices |
| `totalPaid` | `number` | Yes | Cumulative payouts received |
| `active` | `boolean` | Yes | Whether doctor is available |
| `createdAt` | `Timestamp` | Yes | Record creation date |
| `updatedAt` | `Timestamp` | Yes | Last modification date |

**Computed Fields** (client-side):
- `balance`: `totalEarned - totalPaid`

**Validation Rules**:
- `name`: 1-100 characters
- `specialization`: 1-100 characters
- `commissionRate`: 0-100 (percentage)
- `totalEarned`, `totalPaid`: Non-negative numbers

**TypeScript Interface**:
```typescript
interface FirestoreDoctor {
  id: string;
  name: string;
  specialization: string;
  commissionRate: number;
  totalEarned: number;
  totalPaid: number;
  active: boolean;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
```

---

### 4. Service (Billable Service)

**Path**: `/clinics/{clinicId}/services/{serviceId}`

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `id` | `string` | Yes | Firestore document ID |
| `name` | `string` | Yes | Service display name |
| `description` | `string` | Yes | Service description |
| `price` | `number` | Yes | Base price |
| `doctorId` | `string` | No | Associated doctor (optional) |
| `active` | `boolean` | Yes | Whether service is available |
| `createdAt` | `Timestamp` | Yes | Record creation date |
| `updatedAt` | `Timestamp` | Yes | Last modification date |

**Relationships**:
- `doctorId` → `/clinics/{clinicId}/doctors/{doctorId}` (optional 1:1)

**Validation Rules**:
- `name`: 1-100 characters
- `price`: Non-negative number
- `doctorId`: Must exist in doctors collection if provided

**TypeScript Interface**:
```typescript
interface FirestoreService {
  id: string;
  name: string;
  description: string;
  price: number;
  doctorId?: string;
  active: boolean;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
```

---

### 5. Invoice (Financial Record)

**Path**: `/clinics/{clinicId}/invoices/{invoiceId}`

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `id` | `string` | Yes | Firestore document ID |
| `patientName` | `string` | Yes | Patient's full name |
| `patientPhone` | `string` | Yes | Patient's phone number |
| `doctorId` | `string` | Yes | Primary doctor reference |
| `doctorName` | `string` | Yes | Doctor name (denormalized) |
| `services` | `InvoiceService[]` | Yes | Array of services rendered |
| `totalAmount` | `number` | Yes | Sum of service prices |
| `discountTotal` | `number` | Yes | Sum of all discounts |
| `netAmount` | `number` | Yes | Final amount after discounts |
| `paymentMethod` | `'CASH' \| 'BANK'` | Yes | Payment method |
| `status` | `'PAID' \| 'UNPAID'` | Yes | Payment status |
| `comments` | `string` | No | Additional notes |
| `receptionistId` | `string` | Yes | User who created invoice |
| `createdAt` | `Timestamp` | Yes | Invoice creation date |

**Embedded Type - InvoiceService**:
```typescript
interface InvoiceService {
  serviceId: string;
  serviceName: string;
  price: number;
  discount: number;
  doctorId?: string;
}
```

**Relationships**:
- `doctorId` → `/clinics/{clinicId}/doctors/{doctorId}`
- `receptionistId` → `/clinics/{clinicId}/users/{userId}`
- `services[].serviceId` → `/clinics/{clinicId}/services/{serviceId}`
- `services[].doctorId` → `/clinics/{clinicId}/doctors/{doctorId}`

**Validation Rules**:
- `patientName`: 1-100 characters
- `patientPhone`: Valid phone format
- `services`: At least one service required
- `netAmount`: Must equal `totalAmount - discountTotal`
- `status`: Invoices are final upon creation (no draft state)

**TypeScript Interface**:
```typescript
interface FirestoreInvoice {
  id: string;
  patientName: string;
  patientPhone: string;
  doctorId: string;
  doctorName: string;
  services: InvoiceService[];
  totalAmount: number;
  discountTotal: number;
  netAmount: number;
  paymentMethod: 'CASH' | 'BANK';
  status: 'PAID' | 'UNPAID';
  comments: string;
  receptionistId: string;
  createdAt: Timestamp;
}
```

---

### 6. Expense (Operational Cost)

**Path**: `/clinics/{clinicId}/expenses/{expenseId}`

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `id` | `string` | Yes | Firestore document ID |
| `description` | `string` | Yes | Expense description |
| `amount` | `number` | Yes | Expense amount |
| `category` | `string` | Yes | Expense category |
| `date` | `Timestamp` | Yes | Expense date |
| `approved` | `boolean` | Yes | Approval status |
| `addedBy` | `string` | Yes | User name who added |
| `addedByUserId` | `string` | Yes | User ID who added |
| `paymentMethod` | `'CASH' \| 'BANK'` | Yes | Payment method |
| `createdAt` | `Timestamp` | Yes | Record creation date |
| `updatedAt` | `Timestamp` | Yes | Last modification date |

**State Transitions**:
- `approved: false` → `approved: true` (Approval)
- Once approved, affects `balanceCash` or `balanceBank`

**Validation Rules**:
- `description`: 1-500 characters
- `amount`: Positive number
- `category`: Must exist in clinic's `expenseCategories`

**TypeScript Interface**:
```typescript
interface FirestoreExpense {
  id: string;
  description: string;
  amount: number;
  category: string;
  date: Timestamp;
  approved: boolean;
  addedBy: string;
  addedByUserId: string;
  paymentMethod: 'CASH' | 'BANK';
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
```

---

### 7. DoctorPayment (Commission Payout)

**Path**: `/clinics/{clinicId}/doctorPayments/{paymentId}`

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `id` | `string` | Yes | Firestore document ID |
| `doctorId` | `string` | Yes | Doctor receiving payment |
| `doctorName` | `string` | Yes | Doctor name (denormalized) |
| `amount` | `number` | Yes | Payment amount |
| `date` | `Timestamp` | Yes | Payment date |
| `paymentMethod` | `'CASH' \| 'BANK'` | Yes | Payment method |
| `note` | `string` | No | Payment notes |
| `invoiceId` | `string` | No | Linked invoice (optional) |
| `createdAt` | `Timestamp` | Yes | Record creation date |

**Relationships**:
- `doctorId` → `/clinics/{clinicId}/doctors/{doctorId}`
- `invoiceId` → `/clinics/{clinicId}/invoices/{invoiceId}` (optional)

**Side Effects**:
- Creating payment increases doctor's `totalPaid`
- Affects `balanceCash` or `balanceBank`

**Validation Rules**:
- `amount`: Positive number
- `doctorId`: Must exist in doctors collection

**TypeScript Interface**:
```typescript
interface FirestoreDoctorPayment {
  id: string;
  doctorId: string;
  doctorName: string;
  amount: number;
  date: Timestamp;
  paymentMethod: 'CASH' | 'BANK';
  note: string;
  invoiceId?: string;
  createdAt: Timestamp;
}
```

---

### 8. QueueItem (Patient Queue)

**Path**: `/clinics/{clinicId}/queue/{queueItemId}`

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `id` | `string` | Yes | Firestore document ID |
| `patientName` | `string` | Yes | Patient's full name |
| `patientPhone` | `string` | Yes | Patient's phone number |
| `doctorId` | `string` | Yes | Assigned doctor |
| `doctorName` | `string` | Yes | Doctor name (denormalized) |
| `status` | `QueueStatus` | Yes | Current queue status |
| `priority` | `PriorityLevel` | Yes | Queue priority |
| `order` | `number` | Yes | Display order within status |
| `checkInTime` | `Timestamp` | Yes | When patient checked in |
| `startTime` | `Timestamp` | No | When consultation started |
| `endTime` | `Timestamp` | No | When consultation ended |
| `createdAt` | `Timestamp` | Yes | Record creation date |
| `updatedAt` | `Timestamp` | Yes | Last modification date |

**Enums**:
```typescript
enum QueueStatus {
  WAITING = 'WAITING',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED'
}

enum PriorityLevel {
  NORMAL = 'NORMAL',
  URGENT = 'URGENT',
  EMERGENCY = 'EMERGENCY'
}
```

**State Transitions**:
```
WAITING ──────┬──────> IN_PROGRESS ──────> COMPLETED
              │              │
              └──────────────┴──────> CANCELLED
```

**Real-Time Sync**: This collection uses `onSnapshot` listeners for instant updates across all clients.

**Validation Rules**:
- `patientName`: 1-100 characters
- `status`: Valid QueueStatus value
- `priority`: Valid PriorityLevel value
- `startTime`: Required when status changes to IN_PROGRESS
- `endTime`: Required when status changes to COMPLETED

**TypeScript Interface**:
```typescript
interface FirestoreQueueItem {
  id: string;
  patientName: string;
  patientPhone: string;
  doctorId: string;
  doctorName: string;
  status: QueueStatus;
  priority: PriorityLevel;
  order: number;
  checkInTime: Timestamp;
  startTime?: Timestamp;
  endTime?: Timestamp;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
```

---

## Indexes

### Required Composite Indexes

| Collection | Fields | Purpose |
|------------|--------|---------|
| `invoices` | `createdAt` DESC | List invoices by date |
| `expenses` | `date` DESC, `approved` | Filter expenses by date and status |
| `queue` | `status`, `order` ASC | Order queue items within status |
| `queue` | `status`, `checkInTime` ASC | Order waiting patients by check-in |
| `doctorPayments` | `doctorId`, `date` DESC | Doctor payment history |

---

## Data Migration Mapping

| localStorage Field | Firestore Location | Transformation |
|-------------------|-------------------|----------------|
| `state.users` | `/clinics/{id}/users` | Remove `password` field |
| `state.doctors` | `/clinics/{id}/doctors` | Add `active`, timestamps |
| `state.services` | `/clinics/{id}/services` | Add `active`, timestamps |
| `state.invoices` | `/clinics/{id}/invoices` | Convert `createdAt` to Timestamp |
| `state.expenses` | `/clinics/{id}/expenses` | Convert `date` to Timestamp |
| `state.doctorPayments` | `/clinics/{id}/doctorPayments` | Convert `date` to Timestamp |
| `state.queue` | `/clinics/{id}/queue` | Convert all times to Timestamp |
| `state.settings` | `/clinics/{id}` (root doc) | Merge into clinic document |
| `state.expenseCategories` | `/clinics/{id}` (root doc) | Array field on clinic |
| `state.balanceCash` | `/clinics/{id}` (root doc) | Number field on clinic |
| `state.balanceBank` | `/clinics/{id}` (root doc) | Number field on clinic |

---

## Soft Delete Strategy

Entities use soft delete via `active` field where applicable:
- **Doctors**: `active: false` hides from selection lists
- **Services**: `active: false` hides from invoice creation
- **Users**: `active: false` prevents login

Hard delete is used for:
- **Queue items**: Removed after completion/cancellation (end of day cleanup)
- **Invoices, Expenses, Payments**: Retained for audit trail (no delete)
