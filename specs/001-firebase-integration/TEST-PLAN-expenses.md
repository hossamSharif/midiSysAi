# TEST-PLAN: Expenses

Generated: 2026-01-16
Approach: Code-Scanning (v3)

## Codebase Analysis

| File | Path | Purpose |
|------|------|---------|
| Component | components/Expenses.tsx | Main UI for expenses management |
| Service | services/firebase/firestore.ts | DB operations (CRUD) |
| Types | types.ts | Expense interface definition |
| Context | contexts/ClinicContext.tsx | State management & mutations |

## Expense Interface (from types.ts)
```typescript
interface Expense {
  id: string;
  description: string;
  amount: number;
  category: string;
  date: number;
  approved: boolean;
  addedBy: string;
  paymentMethod: 'CASH' | 'BANK';
}
```

## Features Identified from Code Analysis:
1. **Expense List Display** - Shows expenses sorted by date descending
2. **Add Expense Form** - Modal form with description, amount, category, payment method, date
3. **Edit Expense** - Pre-fill form with existing expense data
4. **Delete Expense** - With confirmation dialog
5. **Approve Expense** - Admin-only button for pending expenses
6. **Category Management** - Admin-only modal for adding/deleting expense categories
7. **Payment Method Selection** - CASH or BANK buttons
8. **Balance Updates** - Automatic balance deduction for approved expenses
9. **RTL Support** - Arabic language support

---

## UI Tests (from JSX analysis)
| ID | Test | Expected | Tool | Status |
|----|------|----------|------|--------|
| EXP-UI-1 | Navigate to Expenses page | Page loads with header "المصروفات" or "Expenses" | Chrome | [ ] |
| EXP-UI-2 | Empty state display | Shows "No expenses recorded yet" message when empty | Chrome | [ ] |
| EXP-UI-3 | Add Expense button visible | Blue button with Plus icon is visible | Chrome | [ ] |
| EXP-UI-4 | Manage Categories button (Admin) | Settings button visible for admin users | Chrome | [ ] |
| EXP-UI-5 | Expense card layout | Shows icon, description, category, date, payment method, amount, status | Chrome | [ ] |
| EXP-UI-6 | Status badges | Approved=green, Pending=amber badges display correctly | Chrome | [ ] |
| EXP-UI-7 | Action buttons on hover | Edit/Delete buttons appear on card hover | Chrome | [ ] |

### **HARD STOP** - UI Tests Complete

---

## CRUD Tests (from service analysis)
| ID | Test | Expected | Tool | Status |
|----|------|----------|------|--------|
| EXP-CRUD-1 | Create expense (CASH) | New expense saved to Firestore with CASH payment | Chrome+DB | [ ] |
| EXP-CRUD-2 | Create expense (BANK) | New expense saved to Firestore with BANK payment | Chrome+DB | [ ] |
| EXP-CRUD-3 | Read expenses | Expenses list loads from Firestore | Chrome | [ ] |
| EXP-CRUD-4 | Update expense description | Description change persists | Chrome | [ ] |
| EXP-CRUD-5 | Update expense amount | Amount change persists | Chrome | [ ] |
| EXP-CRUD-6 | Delete expense | Expense removed from Firestore | Chrome | [ ] |
| EXP-CRUD-7 | Approve expense (Admin) | Approved status changes to true | Chrome | [ ] |

### **HARD STOP** - CRUD Tests Complete

---

## Category Management Tests
| ID | Test | Expected | Tool | Status |
|----|------|----------|------|--------|
| EXP-CAT-1 | Open category modal | Modal opens with existing categories listed | Chrome | [ ] |
| EXP-CAT-2 | Add new category | New category appears in list | Chrome | [ ] |
| EXP-CAT-3 | Duplicate category prevention | Alert shows "Category already exists" | Chrome | [ ] |
| EXP-CAT-4 | Delete category | Category removed from list | Chrome | [ ] |
| EXP-CAT-5 | Category in expense form | New category available in dropdown | Chrome | [ ] |

### **HARD STOP** - Category Tests Complete

---

## Balance Calculation Tests (from T032)
| ID | Test | Expected | Tool | Status |
|----|------|----------|------|--------|
| EXP-BAL-1 | Auto-approve for admin | Expense auto-approved, balance deducted | Chrome | [ ] |
| EXP-BAL-2 | Non-admin pending | Expense pending, no balance change | Chrome | [ ] |
| EXP-BAL-3 | Manual approve | Balance deducted after approval | Chrome | [ ] |
| EXP-BAL-4 | Delete approved expense | Balance restored | Chrome | [ ] |
| EXP-BAL-5 | CASH payment deduction | balanceCash decreased | Chrome+DB | [ ] |
| EXP-BAL-6 | BANK payment deduction | balanceBank decreased | Chrome+DB | [ ] |

### **HARD STOP** - Balance Tests Complete

---

## Validation Tests (from form analysis)
| ID | Test | Expected | Tool | Status |
|----|------|----------|------|--------|
| EXP-VAL-1 | Empty description | Form won't submit | Chrome | [ ] |
| EXP-VAL-2 | Zero amount | Form won't submit | Chrome | [ ] |
| EXP-VAL-3 | Valid input | Form submits successfully | Chrome | [ ] |
| EXP-VAL-4 | Date field required | HTML5 validation triggers | Chrome | [ ] |

### **HARD STOP** - Validation Tests Complete

---

## State Tests (from hook analysis)
| ID | Test | Expected | Tool | Status |
|----|------|----------|------|--------|
| EXP-STATE-1 | Form open state | Modal opens/closes correctly | Chrome | [ ] |
| EXP-STATE-2 | Edit mode state | Form pre-fills with expense data | Chrome | [ ] |
| EXP-STATE-3 | Form reset | Form clears after submit/cancel | Chrome | [ ] |
| EXP-STATE-4 | Category modal state | Category modal opens/closes | Chrome | [ ] |

### **HARD STOP** - State Tests Complete

---

## Test Execution Order
1. Login as admin user
2. Navigate to Expenses tab
3. Execute UI tests (EXP-UI-*)
4. Execute CRUD tests (EXP-CRUD-*)
5. Execute Category tests (EXP-CAT-*)
6. Execute Balance tests (EXP-BAL-*)
7. Execute Validation tests (EXP-VAL-*)
8. Execute State tests (EXP-STATE-*)

## Test Account
```yaml
email: hossamsharif1990@gmail.com
password: Hossam1990@
role: admin
```
