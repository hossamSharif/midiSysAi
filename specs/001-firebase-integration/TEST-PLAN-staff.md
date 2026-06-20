# TEST-PLAN: Staff Management (UserManagement)

**Generated**: 2026-01-16
**Approach**: Code-Scanning (v3)
**Feature**: Staff/User Management

---

## Codebase Analysis

| File | Path | Purpose |
|------|------|---------|
| Component | components/UserManagement.tsx | Main UI for staff CRUD |
| Context | contexts/ClinicContext.tsx | Data & mutations |
| Types | types.ts | User interface |
| Firebase | services/firebase/firestore.ts | DB operations |

### Code-Derived Requirements

From `UserManagement.tsx`:
- Table displays users with: name, email, role badge, status badge
- Admin-only: Add button, Edit button, Activate/Deactivate button
- Modal form for add/edit with fields: name, email, password, role
- Roles: ADMIN, RECEPTIONIST
- Status: active (approved) / inactive (pending)
- RTL support based on settings.language

From `types.ts`:
```typescript
interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole; // ADMIN | RECEPTIONIST
  active: boolean;
  password?: string;
}
```

---

## UI Tests

| ID | Test | Expected | Tool | Status |
|----|------|----------|------|--------|
| STAFF-UI-1 | Navigate to Staff tab | Staff page loads with table | Chrome | [ ] |
| STAFF-UI-2 | Staff table headers visible | Name, Role, Status, Action columns | Chrome | [ ] |
| STAFF-UI-3 | Staff list displays | Users shown in table | Chrome | [ ] |
| STAFF-UI-4 | Add Staff button visible (admin) | Button with UserPlus icon | Chrome | [ ] |
| STAFF-UI-5 | Role badge display | ADMIN blue, RECEPTIONIST gray | Chrome | [ ] |
| STAFF-UI-6 | Status badge display | Active=green, Inactive=red | Chrome | [ ] |
| STAFF-UI-7 | Edit button visible (admin) | Edit2 icon button | Chrome | [ ] |
| STAFF-UI-8 | Activate/Deactivate link visible | Text button | Chrome | [ ] |

---

## CRUD Tests

| ID | Test | Expected | Tool | Status |
|----|------|----------|------|--------|
| STAFF-CRUD-1 | Open Add Staff modal | Modal opens with empty form | Chrome | [ ] |
| STAFF-CRUD-2 | Add new staff member | Form submits, user appears in table | Chrome+DB | [ ] |
| STAFF-CRUD-3 | Open Edit modal | Modal opens with user data pre-filled | Chrome | [ ] |
| STAFF-CRUD-4 | Update staff member | Changes saved, table updated | Chrome+DB | [ ] |
| STAFF-CRUD-5 | Toggle staff status | Status changes (activate/deactivate) | Chrome+DB | [ ] |

---

## Form Validation Tests

| ID | Test | Expected | Tool | Status |
|----|------|----------|------|--------|
| STAFF-VAL-1 | Required name field | Form requires name | Chrome | [ ] |
| STAFF-VAL-2 | Required email field | Form requires email | Chrome | [ ] |
| STAFF-VAL-3 | Required password field | Form requires password | Chrome | [ ] |
| STAFF-VAL-4 | Role selection | Dropdown has ADMIN, RECEPTIONIST options | Chrome | [ ] |

---

## Modal Tests

| ID | Test | Expected | Tool | Status |
|----|------|----------|------|--------|
| STAFF-MODAL-1 | Close modal with X button | Modal closes, form resets | Chrome | [ ] |
| STAFF-MODAL-2 | Close modal with Cancel | Modal closes, form resets | Chrome | [ ] |
| STAFF-MODAL-3 | Modal backdrop blur | Background has blur overlay | Chrome | [ ] |

---

## Role-Based Access Tests

| ID | Test | Expected | Tool | Status |
|----|------|----------|------|--------|
| STAFF-ROLE-1 | Admin sees Add button | Button visible | Chrome | [ ] |
| STAFF-ROLE-2 | Admin sees Edit button | Edit icon visible | Chrome | [ ] |
| STAFF-ROLE-3 | Admin sees toggle link | Activate/Deactivate visible | Chrome | [ ] |

---

### **HARD STOP** - Staff Management Complete

Total Tests: 21
