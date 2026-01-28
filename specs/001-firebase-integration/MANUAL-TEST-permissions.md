# Manual Testing Guide: Permission System

## Quick Test Steps

### Prerequisites
1. Start dev server: `npm run dev`
2. Open browser: `http://localhost:5173`

---

## Test 1: Admin can manage permissions

### Steps:
1. **Login as Admin**
   - Email: `hossamsharif1990@gmail.com`
   - Password: `Hossam1990@`

2. **Navigate to Staff Management**
   - Click "Staff" / "الموظفين" in sidebar

3. **Create or Find RECEPTIONIST user**
   - If no staff user exists, click "Add Staff Member"
   - Fill in: Name, Email, Password
   - Set Role to "RECEPTIONIST"
   - Click Save

4. **Open Permission Modal**
   - Find the RECEPTIONIST user in the list
   - Click the Settings icon (⚙️) next to their name
   - Modal should open with title "Manage Staff Permissions"

5. **Verify Default Permissions**
   - ✅ Check "Queue (Waiting List)" shows in green "Always Available" section
   - ✅ Check "Invoices" shows in green "Always Available" section

6. **Toggle Permissions**
   - Toggle "Dashboard" ON (should turn blue)
   - Toggle "Expenses" ON (should turn blue)
   - Leave "Doctors" OFF (should stay gray)
   - Click "Done"

7. **Verify Changes Persisted**
   - Reopen the permission modal for same user
   - ✅ Dashboard should still be ON (blue)
   - ✅ Expenses should still be ON (blue)
   - ✅ Doctors should still be OFF (gray)

---

## Test 2: Staff sees only permitted sections

### Steps:
1. **Logout** (click Logout in sidebar)

2. **Login as RECEPTIONIST**
   - Use the staff user credentials you created
   - Example: `staff@clinic.com` / `password123`

3. **Verify Visible Tabs**
   - ✅ SHOULD SEE:
     - Queue (always)
     - Invoices (always)
     - Dashboard (if granted)
     - Expenses (if granted)

   - ❌ SHOULD NOT SEE:
     - Doctors (if not granted)
     - Daily Accounts (if not granted)
     - Services (admin only)
     - Staff Management (admin only)
     - Settings (admin only)

4. **Test Access**
   - Click on each visible tab
   - ✅ Tab should open without errors
   - ✅ Content should load properly

---

## Test 3: Permission changes reflect immediately

### Steps:
1. **Keep staff user logged in** (in first browser window)

2. **Open new incognito/private window**
   - Login as Admin
   - Navigate to Staff Management
   - Find the logged-in staff user
   - Toggle OFF "Dashboard" permission
   - Click Done

3. **Back to staff user window**
   - Refresh the page (`F5` or `Ctrl+R`)
   - ✅ Dashboard tab should now be hidden
   - ✅ Only Queue, Invoices, and Expenses should remain

---

## Test 4: RTL (Arabic) Support

### Steps:
1. **Login as Admin**

2. **Change Language to Arabic**
   - Go to Settings / الإعدادات
   - Click "العربية" button
   - UI should switch to RTL

3. **Open Permission Modal**
   - Navigate to Staff / الموظفين
   - Click Settings icon for a RECEPTIONIST user
   - ✅ Modal should be RTL
   - ✅ Text should be in Arabic
   - ✅ Toggle switches should be on left side
   - ✅ Default permissions:
     - "قائمة الانتظار" (Queue)
     - "الفواتير" (Invoices)

---

## Test 5: Edge Cases

### Test 5.1: New User (No permissions field)
1. Create brand new RECEPTIONIST user
2. Don't open permissions modal
3. Logout and login as that new user
4. ✅ Should see ONLY Queue and Invoices
5. ✅ No errors in console

### Test 5.2: All Permissions Granted
1. Login as Admin
2. Grant ALL permissions to a staff user
3. Logout and login as that staff user
4. ✅ Should see all tabs except Services, Staff, Settings (admin-only)

### Test 5.3: All Permissions Denied
1. Login as Admin
2. Ensure ALL optional permissions are OFF for a staff user
3. Logout and login as that staff user
4. ✅ Should see ONLY Queue and Invoices

---

## Expected Results Summary

### ✅ Success Criteria:
- [ ] Permission modal opens without errors
- [ ] Toggles work smoothly (blue = granted, gray = denied)
- [ ] Changes persist to Firestore
- [ ] Staff user sees only permitted tabs
- [ ] Queue and Invoices always visible for staff
- [ ] Admin always sees all tabs
- [ ] No console errors
- [ ] RTL works correctly
- [ ] Backward compatible with users who don't have permissions field

### ❌ Failure Indicators:
- Console errors when opening modal
- Toggles don't respond to clicks
- Changes don't persist after refresh
- Staff can see admin-only sections
- Queue or Invoices hidden for staff
- Crash when permissions field is undefined

---

## Browser Console Commands (For Debugging)

```javascript
// Check current user permissions
console.log(JSON.stringify(user.permissions, null, 2));

// Check filtered menu items
console.log(filteredMenuItems.map(item => item.id));

// Check hasPermission function
console.log('dashboard:', hasPermission('dashboard'));
console.log('queue:', hasPermission(null));
```

---

## Screenshot Checklist

When testing, capture:
1. Permission modal with all sections visible
2. Staff user sidebar with limited tabs
3. Admin sidebar with all tabs
4. Toggle switches in both states (on/off)
5. RTL layout in Arabic

---

## Troubleshooting

### Issue: Permission modal doesn't open
- Check browser console for errors
- Verify user role is RECEPTIONIST (Settings icon only shows for RECEPTIONIST)

### Issue: Permissions don't persist
- Check Firestore console
- Verify `updateUser` function is called
- Check network tab for Firestore requests

### Issue: Staff sees all tabs
- Check if user role is actually RECEPTIONIST (not ADMIN)
- Verify `hasPermission` function logic
- Check `filteredMenuItems` in browser console

---

**Testing Time**: ~15-20 minutes
**Priority**: High (core feature)
**Status**: Ready for manual testing
