# ✅ NURSE PORTAL TESTING CHECKLIST

**Date:** April 23, 2026  
**Tester Name:** ________________  
**Start Time:** __________  
**End Time:** __________  

---

## 📊 SETUP PHASE

### Pre-Testing Verification
- [ ] Backend running on port 8080
- [ ] Frontend running on port 5173  
- [ ] Database (PostgreSQL) connected
- [ ] No console errors on browser (F12)
- [ ] Vite dev server showing no errors
- [ ] Backend logs showing no errors

---

## 🔐 PHASE 1: USER SETUP & LOGIN

### Admin User
- [ ] Admin login successful
- [ ] Admin dashboard loads
- [ ] Admin can access all admin menus
- [ ] Admin name/email displayed correctly

### Nurse User Creation
- [ ] Add Nurse button visible in Admin
- [ ] Nurse creation form loads
- [ ] All form fields present (Name, NIC, DOB, Phone, Email, Ward)
- [ ] File upload for images working
- [ ] Form validation working
- [ ] Nurse user created successfully
- [ ] Confirmation message shown
- [ ] Username generated and displayed
- [ ] Password generated and displayed
- [ ] Nurse appears in Nurse List
- **Saved Details:**
  - Nurse Username: ________________
  - Nurse Password: ________________
  - Nurse ID: ________________

### Doctor User Creation
- [ ] Add Doctor button visible
- [ ] Doctor creation form loads
- [ ] All form fields present (Name, NIC, DOB, Phone, Email, Specialization, License)
- [ ] Form validation working
- [ ] Doctor created successfully
- [ ] Username and password generated
- [ ] Doctor appears in Doctor List
- **Saved Details:**
  - Doctor Username: ________________
  - Doctor Password: ________________
  - Doctor ID: ________________

### Receptionist User Creation
- [ ] Add Receptionist form loads
- [ ] Receptionist created successfully
- [ ] Username and password generated
- **Saved Details:**
  - Receptionist Username: ________________
  - Receptionist Password: ________________

---

## 👥 PHASE 2: PATIENT REGISTRATION

### Login as Receptionist
- [ ] Receptionist login successful
- [ ] Receptionist portal loads
- [ ] Receptionist name displayed
- [ ] Access to Patient Registration

### Patient 1 Registration (Rajesh Patel)
- [ ] Patient registration form loads
- [ ] All fields present (Name, Age, Gender, Contact, Blood Type, Address, Emergency Contact)
- [ ] Form validation working
- [ ] Patient registered successfully
- [ ] Patient ID generated (P001)
- [ ] Confirmation message shown
- [ ] Patient appears in patient list
- **Saved Details:**
  - Patient 1 Name: ________________
  - Patient 1 ID: ________________
  - Patient 1 Age: ________________
  - Patient 1 Contact: ________________

### Patient 2 Registration (Priya Sharma)
- [ ] Patient 2 registered successfully
- [ ] Patient ID generated (P002)
- [ ] Patient 2 appears in list
- **Saved Details:**
  - Patient 2 Name: ________________
  - Patient 2 ID: ________________

### Patient 3 Registration (Vikram Singh)
- [ ] Patient 3 registered successfully
- [ ] Patient ID generated (P003)
- [ ] Patient 3 appears in list
- **Saved Details:**
  - Patient 3 Name: ________________
  - Patient 3 ID: ________________

---

## 🏥 PHASE 3: WARD & BED SETUP

### Admin Access
- [ ] Login as Admin again
- [ ] Access Ward Management section
- [ ] Ward management interface loads

### General Ward Creation
- [ ] Ward creation form loads
- [ ] All fields present (Name, Type, Building, Floor, Capacity, Status)
- [ ] Ward "General Ward" created successfully
- [ ] Ward appears in ward list
- [ ] Ward capacity set to 20 beds

### General Ward Beds Creation
- [ ] Bed creation form loads
- [ ] Can add multiple beds
- [ ] Bed codes generated correctly (G101, G102, etc.)
- [ ] Bed types assigned (Single, Double)
- [ ] Status set to "Available"
- [ ] All 5 beds created:
  - [ ] G101: Single, Available
  - [ ] G102: Single, Available
  - [ ] G103: Double, Available
  - [ ] G104: Single, Available
  - [ ] G105: Single, Available
- [ ] Beds visible in bed list with correct status

### ICU Ward Creation
- [ ] ICU Ward created successfully
- [ ] Ward type "ICU" set correctly
- [ ] Capacity set to 10 beds
- [ ] Status "Active"

### ICU Beds Creation
- [ ] All 3 ICU beds created:
  - [ ] ICU-01: ICU, Available
  - [ ] ICU-02: ICU, Available
  - [ ] ICU-03: ICU, Occupied
- [ ] Bed status colors showing correctly
  - [ ] Green for Available
  - [ ] Red for Occupied
  - [ ] Yellow for Maintenance (if any)

---

## 🧪 PHASE 4: LAB SERVICES SETUP

### Lab Tests Addition
- [ ] Lab settings page accessible
- [ ] Service pricing page loads
- [ ] Can add multiple lab tests
- [ ] All 5 lab tests created:
  - [ ] CBC001 - Complete Blood Count - 500
  - [ ] BS001 - Blood Sugar - 300
  - [ ] THY001 - Thyroid Profile - 1200
  - [ ] COVID001 - COVID-19 RT-PCR - 800
  - [ ] ECG001 - ECG - 600
- [ ] Tests appear in lab services list
- [ ] Pricing displayed correctly
- [ ] Sample types assigned

---

## 👨‍⚕️ PHASE 5: NURSE PORTAL ACCESS

### Nurse Login
- [ ] URL: http://localhost:5173/login
- [ ] Username: nurse.priya (or saved username)
- [ ] Password: (use saved password)
- [ ] Login successful
- [ ] Redirect to http://localhost:5173/nurse

### Dashboard Load
- [ ] Dashboard page loads without errors
- [ ] Nurse name displayed
- [ ] Profile picture displayed (if uploaded)
- [ ] Navigation menu visible
- [ ] All menu options accessible

---

## 🛏️ PHASE 6: PATIENT ADMISSION

### Admission Page Access
- [ ] Go to: Nurse Portal → Admissions
- [ ] Admissions page loads
- [ ] Admission form visible

### Admit Patient 1 (Rajesh Patel - P001)
- [ ] Patient dropdown shows registered patients
- [ ] Patient P001 (Rajesh Patel) selectable
- [ ] Ward dropdown populated (General Ward visible)
- [ ] Bed dropdown populated (G101-G105 visible)
- [ ] Doctor dropdown shows available doctors (Dr. Rajesh visible)
- [ ] Form fields all present:
  - [ ] Patient ID
  - [ ] Patient Name (auto-filled)
  - [ ] Ward
  - [ ] Bed
  - [ ] Chief Complaint
  - [ ] Medical History
  - [ ] Allergies
  - [ ] Doctor
  - [ ] Admission Date/Time
- [ ] Can fill all fields
- [ ] Form validates correctly
- [ ] Admission submitted successfully
- [ ] Success message shown: "Patient admitted successfully"
- [ ] Bed G101 status changed to "Occupied"
- [ ] Patient appears in Nurse Patients list

### Admit Patient 2 (Priya Sharma - P002)
- [ ] Patient P002 admitted to bed G102
- [ ] Bed G102 status changed to "Occupied"
- [ ] Admission date recorded
- [ ] Doctor assigned correctly

---

## 💊 PHASE 7: VITAL SIGNS RECORDING

### Vitals Page Access
- [ ] Go to: Nurse Portal → Vitals
- [ ] Vitals page loads
- [ ] Patient list showing admitted patients (P001, P002)

### Record Vitals for Patient 1
- [ ] Select Patient P001 (Rajesh Patel)
- [ ] Click "Add Vitals"
- [ ] Vitals form opens with fields:
  - [ ] Temperature (°C)
  - [ ] Heart Rate (bpm)
  - [ ] Blood Pressure (mmHg)
  - [ ] Respiratory Rate (breaths/min)
  - [ ] Oxygen Saturation (%)
  - [ ] Time/Timestamp
- [ ] Fill vitals data:
  - [ ] Temperature: 38.2
  - [ ] Heart Rate: 92
  - [ ] Blood Pressure: 138/88
  - [ ] Respiratory Rate: 22
  - [ ] Oxygen Saturation: 96
- [ ] Submit vitals
- [ ] Success message shown
- [ ] Vitals appear in patient's vital history
- [ ] Timestamp recorded correctly
- [ ] Abnormal values highlighted (if feature present)

### Record Vitals for Patient 2
- [ ] Select Patient P002 (Priya Sharma)
- [ ] Record different vitals:
  - [ ] Temperature: 37.1
  - [ ] Heart Rate: 78
  - [ ] Blood Pressure: 120/80
  - [ ] Respiratory Rate: 16
  - [ ] Oxygen Saturation: 98
- [ ] Submit successfully
- [ ] Vitals saved and displayed

### Vitals History
- [ ] Both patients show in vitals list
- [ ] Latest vitals displayed first
- [ ] Can view vital trends (if chart available)
- [ ] Historical data intact

---

## 📝 PHASE 8: DAILY NOTES

### Daily Notes Page Access
- [ ] Go to: Nurse Portal → Daily Notes
- [ ] Daily notes page loads
- [ ] Patient list visible

### Add Daily Note for Patient 1
- [ ] Select Patient P001 (Rajesh Patel)
- [ ] Daily note form opens
- [ ] Fields present:
  - [ ] Patient Name (auto-filled)
  - [ ] Date
  - [ ] Time
  - [ ] Note text area
  - [ ] Status dropdown
- [ ] Fill note data:
  - [ ] Date: Today's date
  - [ ] Time: 14:30
  - [ ] Note: "Patient is stable. Fever present (38.2°C). Medication administered. Wound dressing changed. No complications."
  - [ ] Status: Active
- [ ] Submit note
- [ ] Success message shown
- [ ] Note appears in daily notes list
- [ ] Timestamp recorded

### Add Daily Note for Patient 2
- [ ] Select Patient P002 (Priya Sharma)
- [ ] Add note:
  - [ ] Date: Today
  - [ ] Time: 14:45
  - [ ] Note: "Patient responding well to treatment. Abdominal pain reduced. Resting. Fluid intake adequate."
  - [ ] Status: Active
- [ ] Submit successfully
- [ ] Note saved and displayed

### Notes History
- [ ] Both patients have notes visible
- [ ] Notes in chronological order (newest first)
- [ ] Patient names linked correctly
- [ ] Can view individual note details

---

## 🏃 PHASE 9: PATIENT TRANSFER

### Transfer Page Access
- [ ] Go to: Nurse Portal → Patient Transfer
- [ ] Transfer page loads
- [ ] Transfer form visible

### Initiate Transfer
- [ ] Select Patient: P001 (Rajesh Patel)
- [ ] Current Bed: G101 (auto-filled or selectable)
- [ ] New Bed: G103 (from available beds)
- [ ] Reason: "Better accommodation"
- [ ] Notes: "Patient request for different room"
- [ ] Submit transfer
- [ ] Success message shown: "Transfer completed"
- [ ] Verify bed updates:
  - [ ] G101 status changed to "Available"
  - [ ] G103 status changed to "Occupied"
- [ ] Transfer appears in transfer history

### Verify Bed Status Updated
- [ ] Go to: Nurse Portal → Beds
- [ ] Check G101: Available ✅
- [ ] Check G103: Occupied ✅
- [ ] Patient location correctly updated

---

## 📋 PHASE 10: ADMISSIONS VERIFICATION

### Admissions Page
- [ ] Go to: Nurse Portal → Admissions
- [ ] Admissions page loads
- [ ] Both patients showing:
  - [ ] Patient 1: Rajesh Patel (P001) - Bed G103, General Ward
  - [ ] Patient 2: Priya Sharma (P002) - Bed G102, General Ward
- [ ] Admission details visible:
  - [ ] Admission date
  - [ ] Ward assigned
  - [ ] Bed assigned
  - [ ] Doctor assigned
  - [ ] Chief complaint
  - [ ] Medical history
- [ ] Can click to view full admission details

---

## 🛏️ PHASE 11: BED & WARD MANAGEMENT

### Beds Page
- [ ] Go to: Nurse Portal → Beds
- [ ] All beds listed:
  - [ ] General Ward beds (G101-G105)
  - [ ] ICU Ward beds (ICU-01 to ICU-03)
- [ ] Bed status showing correctly:
  - [ ] G101: Available (green)
  - [ ] G102: Occupied (red) - Priya Sharma
  - [ ] G103: Occupied (red) - Rajesh Patel
  - [ ] G104: Available (green)
  - [ ] G105: Available (green)
  - [ ] ICU-01: Available (green)
  - [ ] ICU-02: Available (green)
  - [ ] ICU-03: Occupied (red)
- [ ] Can filter by ward
- [ ] Can filter by status
- [ ] Bed information details available

---

## 🔔 PHASE 12: DASHBOARD VERIFICATION

### Dashboard Metrics
- [ ] Go to: Nurse Portal → Dashboard
- [ ] All metrics displayed:
  - [ ] **Total Patients:** 2 ✅
  - [ ] **Occupied Beds:** 2 ✅
  - [ ] **Available Beds:** 6 ✅ (G101, G104, G105, ICU-01, ICU-02, + others)
  - [ ] **Total Wards:** 2 ✅ (General Ward, ICU Ward)
  - [ ] **Ward Occupancy:** Showing percentages
- [ ] Recent Activities section:
  - [ ] Shows patient admissions
  - [ ] Shows vital recordings
  - [ ] Shows daily notes
  - [ ] Shows transfers
- [ ] Chronological order maintained
- [ ] Activity descriptions clear and accurate

### Dashboard Charts/Graphs (if available)
- [ ] Ward occupancy chart visible
- [ ] Bed utilization chart visible
- [ ] Patient age/gender distribution (if available)
- [ ] Charts rendering correctly
- [ ] Charts updating with new data

---

## 🔔 PHASE 13: NOTIFICATIONS

### Notifications Page
- [ ] Go to: Nurse Portal → Notifications
- [ ] Notifications page loads
- [ ] All notifications from activities visible:
  - [ ] Patient P001 admission notification
  - [ ] Patient P002 admission notification
  - [ ] Vital signs recorded notifications
  - [ ] Daily note saved notifications
  - [ ] Patient transfer notification
- [ ] Timestamps correct
- [ ] Can mark as read/unread
- [ ] Can delete notifications
- [ ] New notifications count showing

---

## 📊 PHASE 14: OTHER FEATURES

### Emergency Beds
- [ ] Go to: Nurse Portal → Emergency Beds
- [ ] Page loads correctly
- [ ] Can manage emergency bed allocations (if applicable)
- [ ] ICU beds listed and manageable

### Inpatient Services
- [ ] Go to: Nurse Portal → Inpatient Services
- [ ] Page loads
- [ ] Can view available services
- [ ] Can request services for admitted patients

### Patient Transfer (full feature)
- [ ] Can initiate transfers between beds
- [ ] Can initiate transfers between wards
- [ ] Transfer history maintained
- [ ] Old bed becomes available
- [ ] New bed becomes occupied

### Settings
- [ ] Go to: Nurse Portal → Settings
- [ ] Profile information displayed
- [ ] Can update personal information
- [ ] Can change password
- [ ] Can set notification preferences
- [ ] Changes saved successfully

### All Routes Accessible
- [ ] `/nurse` - Dashboard ✅
- [ ] `/nurse/patients` - Patients ✅
- [ ] `/nurse/vitals` - Vitals ✅
- [ ] `/nurse/admissions` - Admissions ✅
- [ ] `/nurse/beds` - Beds ✅
- [ ] `/nurse/daily-notes` - Daily Notes ✅
- [ ] `/nurse/emergency-beds` - Emergency Beds ✅
- [ ] `/nurse/notifications` - Notifications ✅
- [ ] `/nurse/patient-transfer` - Patient Transfer ✅
- [ ] `/nurse/settings` - Settings ✅
- [ ] `/nurse/inpatient-services` - Inpatient Services ✅

---

## 🔄 PHASE 15: DATA PERSISTENCE & REFRESH

### Page Refresh Test
- [ ] Go to Dashboard, press F5
- [ ] Data still showing correctly ✅
- [ ] Patient list not affected ✅
- [ ] Vitals data persisted ✅
- [ ] Daily notes persisted ✅

### Logout & Login Test
- [ ] Logout from Nurse Portal
- [ ] Login again with same credentials
- [ ] All data still available ✅
- [ ] Dashboard shows same state ✅

### Browser Tab Test
- [ ] Open Nurse Portal in new tab
- [ ] All data synchronized ✅
- [ ] No duplicate entries ✅

---

## ⚠️ ERROR HANDLING TEST

### Form Validation
- [ ] Try submitting empty admission form
  - [ ] Validation error shown ✅
- [ ] Try submitting vitals with invalid values
  - [ ] Error message shown ✅
- [ ] Try submitting notes without patient selection
  - [ ] Validation working ✅

### Network Error Handling
- [ ] Try loading with network throttled
  - [ ] Loading indicator shows ✅
  - [ ] Error message if timeout ✅

### Data Conflict Handling
- [ ] No duplicate patient entries
- [ ] No duplicate bed assignments
- [ ] Concurrent updates handled correctly

---

## 🎨 UI/UX VERIFICATION

### Visual Quality
- [ ] All pages responsive (test on different sizes)
- [ ] Colors and styling consistent
- [ ] Navigation intuitive
- [ ] Buttons and links working
- [ ] Forms properly formatted
- [ ] Tables readable and sortable (if applicable)

### Performance
- [ ] Dashboard loads in < 2 seconds
- [ ] Patient list loads in < 1 second
- [ ] Form submission < 1 second
- [ ] Page transitions smooth
- [ ] No lag or stuttering

### Accessibility
- [ ] Can navigate with keyboard (Tab key)
- [ ] All buttons accessible
- [ ] Forms usable
- [ ] Text readable

---

## 🐛 ISSUES FOUND

### Critical Issues
| Issue # | Description | Severity | Status | Fix | Verified |
|---------|-------------|----------|--------|-----|----------|
| 1 | | | | | |
| 2 | | | | | |
| 3 | | | | | |

### High Priority Issues
| Issue # | Description | Status | Fix |
|---------|-------------|--------|-----|
| 1 | | | |
| 2 | | | |

### Medium Priority Issues
| Issue # | Description | Status |
|---------|-------------|--------|
| 1 | | |

### Low Priority Issues
| Issue # | Description |
|---------|-------------|
| 1 | |

---

## 📊 FINAL VERIFICATION

### Core Functionality
- [ ] ✅ 3 Patients registered and admitted
- [ ] ✅ Vitals recorded for all admitted patients
- [ ] ✅ Daily notes created for all patients
- [ ] ✅ Patient transfer completed successfully
- [ ] ✅ Bed status updated correctly
- [ ] ✅ All routes accessible without errors
- [ ] ✅ Dashboard metrics accurate
- [ ] ✅ No console errors (check with F12)

### Data Accuracy
- [ ] ✅ Patient names/IDs correct
- [ ] ✅ Vitals values saved accurately
- [ ] ✅ Timestamps recorded correctly
- [ ] ✅ Bed assignments correct
- [ ] ✅ Doctor assignments correct
- [ ] ✅ Ward assignments correct

### System Stability
- [ ] ✅ No crashes or freezing
- [ ] ✅ Consistent performance
- [ ] ✅ Data persists correctly
- [ ] ✅ Logout/Login works
- [ ] ✅ Multiple operations don't cause issues

---

## ✅ FINAL RESULT

### Overall Status
- [ ] **100% OPERATIONAL - READY FOR PRODUCTION**
- [ ] **95-99% OPERATIONAL - MINOR FIXES NEEDED**
- [ ] **80-94% OPERATIONAL - SOME FEATURES BROKEN**
- [ ] **<80% OPERATIONAL - MAJOR ISSUES - STOP TESTING**

### Percentage Complete: _____/100%

### Issues Count:
- Critical: _____
- High: _____
- Medium: _____
- Low: _____

### Recommendation:
- [ ] **PASS - Ready for Production**
- [ ] **PASS WITH MINOR FIXES**
- [ ] **FAIL - Major Issues Need Fixing**

---

## 📝 NOTES & OBSERVATIONS

```
[Use this space to write any additional observations]

________________________________________________________________________

________________________________________________________________________

________________________________________________________________________

________________________________________________________________________
```

---

## ✍️ SIGN-OFF

**Tested By:** _________________________  
**Date:** _________________________  
**Time Started:** _____ **Time Ended:** _____  
**Total Time:** _____ hours  

**Supervisor Approval:** _________________________  
**Date:** _________________________  

---

**Print this checklist and mark as you go for complete testing documentation! ✅**
