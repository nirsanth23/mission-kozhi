# 🏥 Nurse Portal - Complete Real Data Testing Guide
**Date:** April 23, 2026  
**Status:** Ready for Full Testing  

---

## 📋 Table of Contents
1. [System Access & Login](#1-system-access--login)
2. [Data Entry Workflow](#2-data-entry-workflow)
3. [Step-by-Step Testing Guide](#3-step-by-step-testing-guide)
4. [Nurse Portal Features Verification](#4-nurse-portal-features-verification)
5. [Sample Test Data](#5-sample-test-data)
6. [Verification Checklist](#6-verification-checklist)

---

## 1. System Access & Login

### Backend Server
- **URL:** http://localhost:8080
- **Status:** ✅ Running
- **Database:** PostgreSQL (hms_db)

### Frontend Server
- **URL:** http://localhost:5173
- **Status:** ✅ Running
- **Nurse Portal:** http://localhost:5173/nurse

### Default Admin User
- **Username:** admin
- **Password:** Check database (auto-seeded)

---

## 2. Data Entry Workflow

### 📊 Data Entry Order (IMPORTANT - Follow This Sequence):

```
Step 1: Login as Admin
   ↓
Step 2: Add Nurse User
   ↓
Step 3: Add Doctor User
   ↓
Step 4: Add Receptionist User
   ↓
Step 5: Add Patients via Receptionist
   ↓
Step 6: Add Ward & Bed Setup via Admin
   ↓
Step 7: Add Lab Services via Admin
   ↓
Step 8: Login as Nurse
   ↓
Step 9: Test All Nurse Portal Features
```

---

## 3. Step-by-Step Testing Guide

### 🔐 **STEP 1: Login as Admin**

**URL:** http://localhost:5173/login

**Default Admin Credentials:**
- Username: `admin`
- Password: `password` (or check the seeder in code)

**Expected Result:**
- ✅ Login successful
- ✅ Redirect to `/admin` dashboard
- ✅ Can see admin menu options

---

### 👩‍⚕️ **STEP 2: Add Nurse User (via Admin Portal)**

**Path:** Admin → List Nurses → Add Nurse

**URL:** http://localhost:5173/admin/add-user?role=Nurse

**Form Fields to Fill:**

| Field | Sample Value | Notes |
|-------|--------------|-------|
| Full Name | Nurse Priya Sharma | First & last name |
| NIC | 1998756543 | Unique ID number |
| Date of Birth | 1998-03-15 | Birth date |
| Phone Code | +94 | Country code |
| Phone Number | 717234567 | Mobile number |
| Email | nurse.priya@hospital.com | Valid email |
| Ward Assignment | General Ward | Select from dropdown |
| Profile Picture | (Upload image) | Optional |
| NIC Image | (Upload image) | Optional |

**Action:** Click "Create Nurse Account"

**Expected Result:**
- ✅ User created successfully
- ✅ Notification shows: "Nurse user created"
- ✅ Nurse appears in Nurse List
- ✅ System generates credentials

**Save These Details:**
- Nurse Username: `nurse.priya` (or shown in confirmation)
- Nurse Password: (copy from confirmation)
- Nurse ID: (note the ID)

---

### 👨‍⚕️ **STEP 3: Add Doctor User**

**Path:** Admin → List Doctors → Add Doctor

**URL:** http://localhost:5173/admin/add-user?role=Doctor

**Form Fields:**

| Field | Sample Value | Notes |
|-------|--------------|-------|
| Full Name | Dr. Rajesh Kumar | Doctor name |
| NIC | 1995654321 | Unique ID |
| Date of Birth | 1995-06-20 | Birth date |
| Phone | 777654321 | Mobile |
| Email | dr.rajesh@hospital.com | Email |
| Specialization | Cardiology | Select from dropdown |
| License Number | LIC-2024-001 | License ID |
| Ward Assignment | Cardiology Ward | Select ward |
| License Picture | (Upload) | Doctor license |

**Expected Result:**
- ✅ Doctor user created
- ✅ Doctor appears in Doctor List
- ✅ Credentials generated

**Save Details:**
- Doctor Username: `dr.rajesh`
- Doctor Password: (from confirmation)

---

### 🛎️ **STEP 4: Add Receptionist User**

**Path:** Admin → Add User with role=Receptionist

**URL:** http://localhost:5173/admin/add-user?role=Receptionist

**Form Fields:**

| Field | Sample Value |
|-------|--------------|
| Full Name | Receptionist Anjali |
| NIC | 1999876543 |
| Date of Birth | 1999-08-10 |
| Phone | 710234567 |
| Email | receptionist.anjali@hospital.com |

**Expected Result:**
- ✅ Receptionist user created

**Save Details:**
- Receptionist Username: `receptionist.anjali`

---

### 🏥 **STEP 5: Add Patients (via Receptionist Portal)**

**Login as Receptionist:**
- URL: http://localhost:5173/login
- Username: `receptionist.anjali`
- Password: (use saved password)

**Path:** Receptionist → Patient Registration

**Add Patient 1:**

| Field | Value |
|-------|-------|
| Patient Name | Rajesh Patel |
| Age | 45 |
| Gender | Male |
| Contact Number | 9876543210 |
| Email | rajesh.patel@email.com |
| Address | 123 Hospital Lane, City |
| Blood Type | O+ |
| Emergency Contact | 9876543211 |

**Add Patient 2:**

| Field | Value |
|-------|-------|
| Patient Name | Priya Sharma |
| Age | 32 |
| Gender | Female |
| Contact Number | 9123456789 |
| Email | priya.sharma@email.com |
| Address | 456 Medical St, City |
| Blood Type | B+ |
| Emergency Contact | 9123456788 |

**Add Patient 3:**

| Field | Value |
|-------|-------|
| Patient Name | Vikram Singh |
| Age | 58 |
| Gender | Male |
| Contact Number | 8765432109 |
| Email | vikram.singh@email.com |
| Address | 789 Health Ave, City |
| Blood Type | A+ |
| Emergency Contact | 8765432108 |

**Expected Result:**
- ✅ 3 patients registered
- ✅ Patient IDs generated (P001, P002, P003, etc.)
- ✅ Patients visible in patient list
- ✅ Each patient has unique code

**Save Patient IDs:**
- Patient 1 ID: P001 (Rajesh Patel)
- Patient 2 ID: P002 (Priya Sharma)
- Patient 3 ID: P003 (Vikram Singh)

---

### 🛏️ **STEP 6: Add Ward & Bed Setup (via Admin)**

**Login as Admin again**

**Path:** Admin → Ward Management

**Add Ward 1:**

| Field | Value |
|-------|-------|
| Ward Name | General Ward |
| Ward Type | General |
| Building | Main Building |
| Floor | 1st Floor |
| Capacity | 20 beds |
| Status | Active |

**Add Beds in General Ward:**

Create 5 beds:
- Bed 1: G101, Type: Single, Status: Available
- Bed 2: G102, Type: Single, Status: Available
- Bed 3: G103, Type: Double, Status: Available
- Bed 4: G104, Type: Single, Status: Occupied (for testing)
- Bed 5: G105, Type: Single, Status: Available

**Add Ward 2 (ICU):**

| Field | Value |
|-------|-------|
| Ward Name | ICU Ward |
| Ward Type | ICU |
| Building | Main Building |
| Floor | 2nd Floor |
| Capacity | 10 beds |
| Status | Active |

**Add ICU Beds (3 beds):**
- ICU-01, Type: ICU, Status: Available
- ICU-02, Type: ICU, Status: Available
- ICU-03, Type: ICU, Status: Occupied

**Expected Result:**
- ✅ Wards created
- ✅ Beds assigned to wards
- ✅ Bed status showing correctly
- ✅ Ward capacities set

---

### 🧪 **STEP 7: Add Lab Services (via Admin)**

**Path:** Admin → Lab Settings → Service Pricing

**Add Lab Tests:**

| Test Name | Test Code | Category | Price | Sample Type |
|-----------|-----------|----------|-------|-------------|
| Complete Blood Count | CBC001 | Hematology | 500 | Blood |
| Blood Sugar | BS001 | Biochemistry | 300 | Blood |
| Thyroid Profile | THY001 | Endocrinology | 1200 | Blood |
| COVID-19 RT-PCR | COVID001 | Virology | 800 | Swab |
| ECG | ECG001 | Cardiology | 600 | N/A |

**Expected Result:**
- ✅ Lab tests added to system
- ✅ Pricing configured
- ✅ Available for doctor orders

---

### 👶 **STEP 8: Admit Patients (via Nurse Portal)**

**Login as Nurse:**
- URL: http://localhost:5173/login
- Username: `nurse.priya`
- Password: (use saved password)

**URL:** http://localhost:5173/nurse/admissions

**Admit Patient 1 (Rajesh Patel):**

| Field | Value |
|-------|-------|
| Patient ID | P001 (Rajesh Patel) |
| Admission Date | Today's date |
| Ward | General Ward |
| Bed | G101 |
| Chief Complaint | High Fever, Cough |
| Medical History | Diabetes, Hypertension |
| Allergies | Penicillin |
| Assigned Doctor | Dr. Rajesh Kumar |

**Admit Patient 2 (Priya Sharma):**

| Field | Value |
|-------|-------|
| Patient ID | P002 (Priya Sharma) |
| Admission Date | Today's date |
| Ward | General Ward |
| Bed | G102 |
| Chief Complaint | Abdominal Pain |
| Medical History | GERD |
| Allergies | None |
| Assigned Doctor | Dr. Rajesh Kumar |

**Expected Result:**
- ✅ Patients admitted successfully
- ✅ Bed status changed to "Occupied"
- ✅ Patients appear in Nurse Patients list
- ✅ Admission confirmation shown

---

## 4. Nurse Portal Features Verification

### ✅ **Feature 1: Nurse Dashboard**
**URL:** http://localhost:5173/nurse

**What to Check:**
- ✅ Dashboard loads without errors
- ✅ Shows total patients count
- ✅ Shows occupied beds
- ✅ Shows pending tasks
- ✅ Displays recent admissions
- ✅ Shows nurse name and profile

**Expected Data:**
- Total Patients: 2 (admitted)
- Occupied Beds: 2
- Available Beds: 3
- Total Wards: 2

---

### ✅ **Feature 2: Patient Vitals**
**URL:** http://localhost:5173/nurse/vitals

**Test Case:**
1. Click on Patient: Rajesh Patel (P001)
2. Click "Add Vitals"
3. Fill vitals data:

| Vital | Value | Normal Range |
|-------|-------|--------------|
| Temperature | 38.2 | 36.5-37.5 |
| Heart Rate | 92 | 60-100 |
| Blood Pressure | 138/88 | <120/80 |
| Respiratory Rate | 22 | 12-20 |
| Oxygen Saturation | 96 | 95-100 |

4. Click "Save Vitals"

**Expected Result:**
- ✅ Vitals saved successfully
- ✅ Timestamp recorded
- ✅ Status showing abnormal vitals in red
- ✅ History visible in vitals list

---

### ✅ **Feature 3: Daily Notes**
**URL:** http://localhost:5173/nurse/daily-notes

**Test Case:**
1. Select Patient: Rajesh Patel (P001)
2. Add Daily Note:

```
Date: Today
Time: 14:30
Note: Patient is stable. Vitals normal except slight fever 
(38.2°C). Patient responding well to medication. Wound dressing 
changed. No complications observed.
Status: Active
```

3. Click "Save Note"

**Expected Result:**
- ✅ Note saved with timestamp
- ✅ Note visible in daily notes list
- ✅ Patient name and ID linked correctly
- ✅ Chronological order maintained

---

### ✅ **Feature 4: Bed & Ward Management**
**URL:** http://localhost:5173/nurse/beds

**Test Case:**
1. View all beds
2. Check bed status colors:
   - Green = Available
   - Red = Occupied
   - Yellow = Under Maintenance

**Expected Data:**
```
General Ward:
├─ G101: Occupied (Rajesh Patel)
├─ G102: Occupied (Priya Sharma)
├─ G103: Available
├─ G104: Available
└─ G105: Available

ICU Ward:
├─ ICU-01: Available
├─ ICU-02: Available
└─ ICU-03: Occupied
```

---

### ✅ **Feature 5: Admissions**
**URL:** http://localhost:5173/nurse/admissions

**Check:**
- ✅ Shows all admitted patients (2)
- ✅ Displays admission date
- ✅ Shows assigned doctor
- ✅ Shows ward and bed assignment
- ✅ Shows chief complaint
- ✅ Can view full admission details

---

### ✅ **Feature 6: Patient Transfer**
**URL:** http://localhost:5173/nurse/patient-transfer

**Test Case:**
1. Initiate transfer for Rajesh Patel from G101 to G103
2. Fill transfer form:
   - From Bed: G101
   - To Bed: G103
   - Reason: Better accommodation
   - Notes: Patient request for better location

3. Submit transfer

**Expected Result:**
- ✅ Transfer request created
- ✅ Beds updated (G101 now Available, G103 now Occupied)
- ✅ Transfer history recorded
- ✅ Confirmation message shown

---

### ✅ **Feature 7: Notifications**
**URL:** http://localhost:5173/nurse/notifications

**Check:**
- ✅ New patient admissions show as notification
- ✅ Transfer requests show notifications
- ✅ Lab reports available show notifications
- ✅ Doctor orders show notifications

**Expected Notifications:**
- Rajesh Patel admitted
- Priya Sharma admitted
- New vital signs recorded
- Daily note saved

---

### ✅ **Feature 8: Inpatient Services**
**URL:** http://localhost:5173/nurse/inpatient-services

**Check:**
- ✅ Can view available services
- ✅ Can request services for patients
- ✅ Shows service status

**Test Case:**
1. Request room service for Rajesh Patel
2. Request additional pillow
3. Request meal adjustment

**Expected Result:**
- ✅ Service request created
- ✅ Timestamp recorded
- ✅ Service status tracked

---

### ✅ **Feature 9: Settings**
**URL:** http://localhost:5173/nurse/settings

**Test Case:**
1. Update profile information
2. Change notification preferences
3. Update password

**Expected Result:**
- ✅ Profile updated successfully
- ✅ Preferences saved
- ✅ Confirmation message shown

---

## 5. Sample Test Data

### Mock Patients (Pre-loaded in Database)

```sql
INSERT INTO public.patient_details (
    patient_code, name, nic, mobile_number, 
    date_of_birth, admitted_on, updated_at
) VALUES
    ('P001', 'Rajesh Patel', '1976-03-21', '+91 9876543210', 
     '1976-03-21', CURRENT_DATE - 1, NOW()),
    ('P002', 'Priya Sharma', '1992-07-14', '+91 9123456789', 
     '1992-07-14', CURRENT_DATE - 1, NOW()),
    ('P003', 'Vikram Singh', '1968-11-03', '+91 8765432109', 
     '1968-11-03', CURRENT_DATE - 2, NOW());
```

### Sample Vitals Format

```json
{
  "patientId": "P001",
  "temperature": 38.2,
  "heartRate": 92,
  "bloodPressure": "138/88",
  "respiratoryRate": 22,
  "oxygenSaturation": 96,
  "recordedAt": "2026-04-23T14:30:00",
  "recordedBy": "nurse.priya"
}
```

### Sample Daily Note Format

```json
{
  "patientId": "P001",
  "date": "2026-04-23",
  "time": "14:30",
  "note": "Patient is stable. Vitals checked. Wound dressing changed.",
  "status": "active",
  "recordedBy": "nurse.priya"
}
```

---

## 6. Verification Checklist

### 🔐 **Authentication & Access**
- [ ] Admin can login with default credentials
- [ ] Nurse can login after account creation
- [ ] Doctor can login after account creation
- [ ] Receptionist can login after account creation
- [ ] Only authorized users can access respective portals
- [ ] Logout works correctly

### 👥 **User Management**
- [ ] Admin can create nurse users
- [ ] Admin can create doctor users
- [ ] Admin can create receptionist users
- [ ] Users appear in respective lists
- [ ] User credentials generated correctly
- [ ] Duplicate usernames prevented

### 🏥 **Admission & Registration**
- [ ] Receptionist can register new patients
- [ ] Patients get unique IDs (P001, P002, etc.)
- [ ] Nurse can view all patients
- [ ] Nurse can admit patients to beds
- [ ] Admission date/time recorded
- [ ] Doctor assignment working

### 🛏️ **Bed & Ward Management**
- [ ] Wards created successfully
- [ ] Beds assigned to wards
- [ ] Bed availability status correct
- [ ] Bed status updates on admission
- [ ] Bed status updates on transfer
- [ ] Ward capacity tracked

### 📊 **Vitals Recording**
- [ ] Nurse can add vitals for admitted patients
- [ ] All vital parameters recorded (Temp, HR, BP, RR, O2)
- [ ] Timestamp added automatically
- [ ] Vitals appear in patient history
- [ ] Abnormal values highlighted
- [ ] Historical graph visible

### 📝 **Daily Notes**
- [ ] Nurse can add daily notes
- [ ] Notes linked to correct patient
- [ ] Date/time recorded
- [ ] Notes appear in chronological order
- [ ] Can view note history
- [ ] Can edit notes (if allowed)

### 🏃 **Patient Transfer**
- [ ] Transfer request can be created
- [ ] Source and destination beds valid
- [ ] Bed status updates after transfer
- [ ] Transfer reason recorded
- [ ] Transfer history maintained
- [ ] Notifications sent on transfer

### 🔔 **Notifications**
- [ ] New admissions generate notifications
- [ ] Transfers generate notifications
- [ ] Notifications appear in real-time
- [ ] Can mark notifications as read
- [ ] Notification count accurate

### 📋 **Dashboard Metrics**
- [ ] Total patients count correct
- [ ] Occupied beds count accurate
- [ ] Available beds count accurate
- [ ] Ward statistics displayed
- [ ] Recent activity shown
- [ ] All metrics update in real-time

### 🎯 **Data Accuracy**
- [ ] All entered data saved correctly
- [ ] No data loss on page refresh
- [ ] Timestamps are accurate
- [ ] Patient IDs consistent
- [ ] No duplicate records
- [ ] Search functionality working

### ⚠️ **Error Handling**
- [ ] Error messages clear and helpful
- [ ] Forms validate input correctly
- [ ] Missing required fields caught
- [ ] Invalid data rejected
- [ ] Error recovery possible
- [ ] Success messages shown

---

## 🚀 Performance Verification

### Response Times
- [ ] Page load: < 2 seconds
- [ ] Data fetch: < 1 second
- [ ] Form submission: < 1 second
- [ ] Search: < 0.5 seconds
- [ ] Chart rendering: < 1 second

### Data Consistency
- [ ] Same data across page refreshes
- [ ] Real-time updates working
- [ ] No race conditions
- [ ] Database transactions correct
- [ ] Concurrent operations handled

---

## 📋 Final Verification Report

After completing all tests above, fill in this final checklist:

### Overall Status
- [ ] **All features working:** YES / NO
- [ ] **No critical errors:** YES / NO
- [ ] **Data accuracy:** YES / NO
- [ ] **Performance acceptable:** YES / NO
- [ ] **Nurse portal 100% operational:** YES / NO

### Issues Found (if any)
```
Issue #1: [Description]
  Severity: Critical / High / Medium / Low
  Status: Not Fixed / Fixed / In Progress
  
Issue #2: [Description]
  Severity: Critical / High / Medium / Low
  Status: Not Fixed / Fixed / In Progress
```

### Recommendation
- [ ] **Ready for Production:** YES / NO
- [ ] **Needs More Testing:** YES / NO
- [ ] **Bugs Need Fixing:** YES / NO

---

## 📞 Quick Reference

### API Endpoints
| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/nurse/patients` | GET | List all patients |
| `/api/nurse/admissions` | GET/POST | Admissions |
| `/api/nurse/beds` | GET | Bed status |
| `/api/nurse/daily-notes` | GET/POST | Daily notes |
| `/api/nurse/vitals` | GET/POST | Vital records |
| `/api/auth/login` | POST | User login |

### Useful URLs
- Admin Dashboard: http://localhost:5173/admin
- Nurse Portal: http://localhost:5173/nurse
- Login Page: http://localhost:5173/login
- Backend API: http://localhost:8080/api

### Database Info
- Host: localhost:5432
- Database: hms_db
- User: infera
- Password: 12345678

---

## ✅ Sign-off

**Tested By:** [Your Name]  
**Date:** [Date]  
**Time Spent:** [Hours]  
**Overall Status:** 🟢 READY FOR PRODUCTION / 🟡 NEEDS FIXES / 🔴 MAJOR ISSUES

**Signature:** ________________

---

**Note:** This is a comprehensive testing guide. All features must work with real data for the system to be considered production-ready. Follow the sequence exactly as mentioned for best results.
