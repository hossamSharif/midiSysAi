# TEST-PLAN: Settings

Generated: 2026-01-16
Approach: Code-Scanning (v3)

## Codebase Analysis

| File | Path | Purpose |
|------|------|---------|
| Component | components/SettingsTab.tsx | Main UI - Settings page with language/currency controls |
| Service | services/firebase/firestore.ts | DB ops - updateClinicSettings function |
| Context | contexts/ClinicContext.tsx | State management - settings, updateSettings |
| Types | types.ts | Data model - ClinicSettings interface |
| Translations | translations.ts | i18n - system_settings, language, currency keys |

## Feature Summary

SettingsTab allows admins to:
1. Change language (English/Arabic)
2. Update currency symbol
3. Update currency code/name

Role restriction: Only admin users can modify settings (T068).

## UI Tests (from JSX analysis)

| ID | Test | Expected | Tool | Status |
|----|------|----------|------|--------|
| SET-UI-1 | Navigate to Settings page | Page loads with system settings heading | Chrome | [ ] |
| SET-UI-2 | Settings heading visible | "System Settings" / "إعدادات النظام" text displayed | Chrome | [ ] |
| SET-UI-3 | Language label visible | "Language" label shown with icon | Chrome | [ ] |
| SET-UI-4 | Language buttons visible | "English" and "العربية" buttons shown | Chrome | [ ] |
| SET-UI-5 | Currency symbol input visible | Currency symbol input field shown | Chrome | [ ] |
| SET-UI-6 | Currency code input visible | Currency code input field shown | Chrome | [ ] |
| SET-UI-7 | Globe icon visible | Globe icon displayed in settings header | Chrome | [ ] |

## Role-Based Access Tests (from T068)

| ID | Test | Expected | Tool | Status |
|----|------|----------|------|--------|
| SET-ROLE-1 | Admin sees editable fields | All inputs enabled and clickable | Chrome | [ ] |
| SET-ROLE-2 | Non-admin warning banner | Warning banner shows "Only administrators can modify settings" | Chrome | [ ] |
| SET-ROLE-3 | Non-admin fields disabled | Inputs have disabled attribute and gray styling | Chrome | [ ] |

## CRUD Tests (from service analysis)

| ID | Test | Expected | Tool | Status |
|----|------|----------|------|--------|
| SET-CRUD-1 | Change language to Arabic | Language persists, UI becomes RTL | Chrome | [ ] |
| SET-CRUD-2 | Change language back to English | Language persists, UI becomes LTR | Chrome | [ ] |
| SET-CRUD-3 | Update currency symbol | Symbol persists and shows in field | Chrome | [ ] |
| SET-CRUD-4 | Update currency code | Code persists and shows in field | Chrome | [ ] |

## State Tests (from hook analysis)

| ID | Test | Expected | Tool | Status |
|----|------|----------|------|--------|
| SET-STATE-1 | Settings loaded from Firestore | Current settings displayed on load | Chrome | [ ] |
| SET-STATE-2 | Settings sync across tabs | Change in one tab reflects in another | Chrome | [ ] |

## i18n Tests (from translations analysis)

| ID | Test | Expected | Tool | Status |
|----|------|----------|------|--------|
| SET-i18n-1 | English labels display | "System Settings", "Language", "Currency Symbol", "Currency Code" shown | Chrome | [ ] |
| SET-i18n-2 | Arabic labels display | "إعدادات النظام", "اللغة", "علامة العملة", "رمز العملة" shown | Chrome | [ ] |
| SET-i18n-3 | RTL layout in Arabic | Page direction is RTL when Arabic selected | Chrome | [ ] |

## Accessibility Tests

| ID | Test | Expected | Tool | Status |
|----|------|----------|------|--------|
| SET-A11Y-1 | Labels have for attributes | Input labels properly associated | Chrome | [ ] |
| SET-A11Y-2 | Language group has aria-label | Language button group has aria-label | Chrome | [ ] |
| SET-A11Y-3 | Role alert on non-admin banner | Warning banner has role="alert" | Chrome | [ ] |

---

### **HARD STOP** - Settings Complete

## Test Execution Order

1. Login as admin (hossamsharif1990@gmail.com / Hossam1990@)
2. Navigate to Settings tab
3. Execute UI tests (SET-UI-*)
4. Execute i18n tests (SET-i18n-*)
5. Execute CRUD tests (SET-CRUD-*)
6. Execute State tests (SET-STATE-*)
7. Execute A11y tests (SET-A11Y-*)
8. Logout and login as non-admin user (if available) or test role restriction

## Test Accounts

```yaml
primary:
  email: hossamsharif1990@gmail.com
  password: Hossam1990@
  role: admin
```
