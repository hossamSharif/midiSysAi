# TEST-PLAN: Patient Queue

**Generated**: 2026-01-17
**Approach**: Code-Scanning (v3)
**Feature**: QueueManager - Real-time patient queue management

---

## Codebase Analysis

| File | Path | Purpose |
|------|------|---------|
| Component | `components/QueueManager.tsx` | Main UI - queue display, add patient, status transitions |
| Service | `services/firebase/firestore.ts` | Firestore CRUD operations for queue |
| Hooks | `services/firebase/hooks.ts` | `useQueueListener` - real-time subscription + optimistic updates |
| Types | `types.ts` | `QueueItem`, `QueueStatus`, `PriorityLevel` |
| Translations | `translations.ts` | i18n keys for EN/AR |

## Feature Functionality (from code analysis)

### Core Features:
1. **Real-time queue subscription** - `useQueueListener` hook with Firestore `onSnapshot`
2. **Add patient to queue** - Form modal with patient name, phone, doctor, priority
3. **Status transitions** - WAITING → IN_PROGRESS → COMPLETED/CANCELLED
4. **Drag-and-drop reordering** - Change queue position for waiting patients
5. **Doctor filtering** - Filter queue by selected doctor
6. **Priority levels** - NORMAL, URGENT, EMERGENCY with visual indicators
7. **Live wait time** - Timer showing time since check-in

### Data Model (QueueItem):
- `id`: string
- `patientName`: string (required)
- `patientPhone`: string (optional)
- `doctorId`: string (required)
- `doctorName`: string
- `status`: WAITING | IN_PROGRESS | COMPLETED | CANCELLED
- `priority`: NORMAL | URGENT | EMERGENCY
- `checkInTime`: number (timestamp)
- `startTime`: number (when IN_PROGRESS)
- `endTime`: number (when COMPLETED/CANCELLED)

---

## UI Tests (from JSX analysis)

| ID | Test | Expected | Tool | Status |
|----|------|----------|------|--------|
| Q-UI-1 | Queue page loads | Page renders without errors | Chrome | [ ] |
| Q-UI-2 | Doctor filter dropdown visible | Shows "All Doctors" + list | Chrome | [ ] |
| Q-UI-3 | Add to Queue button visible | Blue button with "Add to Queue" text | Chrome | [ ] |
| Q-UI-4 | Waiting list section visible | Shows "Waiting" header with count | Chrome | [ ] |
| Q-UI-5 | In Progress section visible | Shows "In Progress" header | Chrome | [ ] |
| Q-UI-6 | Empty state displays correctly | Shows empty message when no patients | Chrome | [ ] |
| Q-UI-7 | RTL support for Arabic | Page renders correctly in RTL | Chrome | [ ] |

### **HARD STOP** - Verify all UI tests complete before continuing

---

## CRUD Tests (from service analysis)

| ID | Test | Expected | Tool | Status |
|----|------|----------|------|--------|
| Q-CRUD-1 | Add patient to queue | Patient appears in waiting list | Chrome+Firebase | [ ] |
| Q-CRUD-2 | Patient data persists | Patient visible after page refresh | Chrome+Firebase | [ ] |
| Q-CRUD-3 | Start session (WAITING → IN_PROGRESS) | Patient moves to In Progress | Chrome | [ ] |
| Q-CRUD-4 | Finish session (IN_PROGRESS → COMPLETED) | Patient removed from active view | Chrome | [ ] |
| Q-CRUD-5 | Cancel patient (WAITING → CANCELLED) | Patient removed from waiting list | Chrome | [ ] |

### **HARD STOP** - Verify all CRUD tests complete before continuing

---

## Form Validation Tests (from form analysis)

| ID | Test | Expected | Tool | Status |
|----|------|----------|------|--------|
| Q-VAL-1 | Add modal opens | Modal appears on button click | Chrome | [ ] |
| Q-VAL-2 | Patient name required | Form won't submit without name | Chrome | [ ] |
| Q-VAL-3 | Doctor selection required | Form won't submit without doctor | Chrome | [ ] |
| Q-VAL-4 | Phone optional | Form submits without phone | Chrome | [ ] |
| Q-VAL-5 | Priority defaults to Normal | Priority dropdown shows Normal | Chrome | [ ] |
| Q-VAL-6 | Modal closes on cancel | Modal disappears, no submission | Chrome | [ ] |
| Q-VAL-7 | Modal closes on successful submit | Modal closes after adding patient | Chrome | [ ] |

### **HARD STOP** - Verify all validation tests complete before continuing

---

## State/Hook Tests (from hook analysis)

| ID | Test | Expected | Tool | Status |
|----|------|----------|------|--------|
| Q-STATE-1 | Loading state displays | Spinner shows during initial load | Chrome | [ ] |
| Q-STATE-2 | Error state displays | Error message shows on failure | Chrome | [ ] |
| Q-STATE-3 | Doctor filter works | Queue filters by selected doctor | Chrome | [ ] |
| Q-STATE-4 | Priority visual indicator | Emergency/Urgent show colored badges | Chrome | [ ] |
| Q-STATE-5 | Wait time updates | Wait time changes over time | Chrome | [ ] |

### **HARD STOP** - Verify all state tests complete before continuing

---

## Interaction Tests (from event handlers)

| ID | Test | Expected | Tool | Status |
|----|------|----------|------|--------|
| Q-INT-1 | Move up button works | Patient moves up in queue | Chrome | [ ] |
| Q-INT-2 | Move down button works | Patient moves down in queue | Chrome | [ ] |
| Q-INT-3 | Move to top button works | Patient jumps to position 1 | Chrome | [ ] |
| Q-INT-4 | Drag and drop reordering | Patient can be dragged to new position | Chrome | [ ] |
| Q-INT-5 | Optimistic UI updates | UI updates immediately, syncs later | Chrome | [ ] |

### **HARD STOP** - Verify all interaction tests complete before continuing

---

## i18n Tests (from translations.ts)

| ID | Test | Expected | Tool | Status |
|----|------|----------|------|--------|
| Q-i18n-1 | English labels display | All labels in English | Chrome | [ ] |
| Q-i18n-2 | Arabic labels display | All labels in Arabic when switched | Chrome | [ ] |
| Q-i18n-3 | Queue nav label | Shows "Patient Queue" / "قائمة الانتظار" | Chrome | [ ] |
| Q-i18n-4 | Status labels | WAITING/IN_PROGRESS show correctly | Chrome | [ ] |
| Q-i18n-5 | Priority labels | Normal/Urgent/Emergency show correctly | Chrome | [ ] |

### **HARD STOP** - Verify all i18n tests complete before continuing

---

## Test Execution Notes

### Prerequisites:
- Dev server running on http://localhost:5173
- Valid test account: hossamsharif1990@gmail.com / Hossam1990@
- At least one doctor must exist in the system

### Navigation:
1. Login with test credentials
2. Click "Patient Queue" / "قائمة الانتظار" in sidebar

### Test Data:
- Patient Name: "Test Patient [timestamp]"
- Phone: "0501234567"
- Priority: Use NORMAL unless testing priority features
- Doctor: Select first available

---

## Summary

| Category | Count |
|----------|-------|
| UI Tests | 7 |
| CRUD Tests | 5 |
| Validation Tests | 7 |
| State Tests | 5 |
| Interaction Tests | 5 |
| i18n Tests | 5 |
| **Total** | **34** |
