# TEST-PLAN: Invoices Feature

Generated: 2026-01-16
Approach: Code-Scanning (v3)
Branch: 001-firebase-integration

## Codebase Analysis

| File | Path | Purpose |
|------|------|---------|
| Component | `components/Invoices.tsx` | Main UI for invoice management |
| Service | `services/firebase/firestore.ts` | Firestore CRUD operations |
| Types | `types.ts` (Invoice interface) | Data model |
| Context | `contexts/ClinicContext.tsx` | State management, mutations |
| Hooks | `services/firebase/hooks.ts` | Firebase hooks |

## Invoice Data Model

```typescript
interface Invoice {
  id: string;
  patientName: string;
  patientPhone: string;
  doctorId: string;
  doctorName: string;
  services: {
    serviceId: string;
    serviceName: string;
    price: number;
    discount: number;
    doctorId?: string;
  }[];
  totalAmount: number;
  discountTotal: number;
  netAmount: number;
  paymentMethod: 'CASH' | 'BANK';
  status: 'PAID' | 'UNPAID';
  comments: string;
  createdAt: number;
  receptionistId: string;
}
```

---

## UI Tests (from JSX analysis)

| ID | Test | Expected | Tool | Status |
|----|------|----------|------|--------|
| INV-UI-1 | Page loads when navigating to Invoices | Invoice page renders with table | Chrome | [ ] |
| INV-UI-2 | Invoice table displays | Table shows headers: ID, Patient, Doctor, Status, Amount, Action | Chrome | [ ] |
| INV-UI-3 | Search input visible and functional | Search bar filters invoices by name/ID | Chrome | [ ] |
| INV-UI-4 | Status filter dropdown works | Filter options: All, Paid, Unpaid | Chrome | [ ] |
| INV-UI-5 | "Create Invoice" button visible | Blue button with Plus icon | Chrome | [ ] |
| INV-UI-6 | Create invoice modal opens | Modal with form fields appears | Chrome | [ ] |
| INV-UI-7 | Invoice detail view modal opens | Click row opens detail modal | Chrome | [ ] |
| INV-UI-8 | Edit invoice button works | Opens edit modal with prefilled data | Chrome | [ ] |
| INV-UI-9 | Empty state displayed | "No matching invoices found" when no results | Chrome | [ ] |

### **SECTION COMPLETE** - UI Tests

---

## CRUD Tests (from service analysis)

| ID | Test | Expected | Tool | Status |
|----|------|----------|------|--------|
| INV-CRUD-1 | Create invoice | Invoice saved to Firestore | Chrome+DB | [ ] |
| INV-CRUD-2 | Read invoices | Invoice list loads from Firestore | Chrome+DB | [ ] |
| INV-CRUD-3 | Update invoice | Changes persist to Firestore | Chrome+DB | [ ] |
| INV-CRUD-4 | Delete invoice | Invoice removed from Firestore | Chrome+DB | [ ] |

### **SECTION COMPLETE** - CRUD Tests

---

## Validation Tests (from form analysis)

| ID | Test | Expected | Tool | Status |
|----|------|----------|------|--------|
| INV-VAL-1 | Patient name required | Form requires patient name (defaults to Walk-in) | Chrome | [ ] |
| INV-VAL-2 | Doctor selection required | Error shown if no doctor selected | Chrome | [ ] |
| INV-VAL-3 | At least one service required | Error shown if no services added | Chrome | [ ] |
| INV-VAL-4 | Service discount validation | Discount cannot exceed price | Chrome | [ ] |
| INV-VAL-5 | Price validation | Price cannot be negative | Chrome | [ ] |

### **SECTION COMPLETE** - Validation Tests

---

## Business Logic Tests (from code analysis)

| ID | Test | Expected | Tool | Status |
|----|------|----------|------|--------|
| INV-BL-1 | Net amount calculation | netAmount = totalAmount - discountTotal | Chrome | [ ] |
| INV-BL-2 | Commission calculation | Doctor earnings updated on invoice creation | Chrome | [ ] |
| INV-BL-3 | Balance update CASH | Cash balance increases for PAID+CASH invoices | Chrome | [ ] |
| INV-BL-4 | Balance update BANK | Bank balance increases for PAID+BANK invoices | Chrome | [ ] |
| INV-BL-5 | Service-level doctor assignment | Services can have different doctors | Chrome | [ ] |
| INV-BL-6 | Delete rollback | Doctor earnings and balance reverted on delete | Chrome | [ ] |
| INV-BL-7 | Edit rollback and reapply | Editing recalculates all financial updates | Chrome | [ ] |

### **SECTION COMPLETE** - Business Logic Tests

---

## State Tests (from hook analysis)

| ID | Test | Expected | Tool | Status |
|----|------|----------|------|--------|
| INV-STATE-1 | Loading state | Loader shown while fetching | Chrome | [ ] |
| INV-STATE-2 | Empty state | Message shown when no invoices | Chrome | [ ] |
| INV-STATE-3 | Filter state persistence | Status filter maintains selection | Chrome | [ ] |
| INV-STATE-4 | Selection state | Bulk selection checkboxes work (Admin) | Chrome | [ ] |
| INV-STATE-5 | Modal state | Modal opens/closes correctly | Chrome | [ ] |

### **SECTION COMPLETE** - State Tests

---

## RTL/i18n Tests (from isRTL analysis)

| ID | Test | Expected | Tool | Status |
|----|------|----------|------|--------|
| INV-RTL-1 | Arabic layout | Page renders RTL for Arabic | Chrome | [ ] |
| INV-RTL-2 | Translation keys | All text uses t() function | Chrome | [ ] |
| INV-RTL-3 | Currency symbol | Shows configured currency | Chrome | [ ] |

### **SECTION COMPLETE** - RTL/i18n Tests

---

## Test Execution Plan

1. Navigate to app at localhost:5173
2. Login with test credentials
3. Navigate to Invoices tab
4. Execute UI tests sequentially
5. Execute CRUD tests with DB verification
6. Execute Validation tests
7. Execute Business Logic tests
8. Execute State tests
9. Execute RTL/i18n tests (if Arabic enabled)

## Test Credentials

```yaml
email: hossamsharif1990@gmail.com
password: Hossam1990@
role: admin
```

---

### **HARD STOP** - Invoices Feature Complete
