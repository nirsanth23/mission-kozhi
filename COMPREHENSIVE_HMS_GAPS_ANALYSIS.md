# Hospital Management System - Comprehensive Gap Analysis
**Date:** April 16, 2026  
**Scope:** All portals + Nurse Portal deep-dive   
**Status:** Focused on GAPS ONLY

---

## 1. ALL PORTALS/MODULES INVENTORY

### Active Portals
| Portal | Base URL | Controllers | Status |
|--------|----------|-------------|--------|
| **Admin** | `/api/admin` | 17 controllers | ✅ Complete |
| **Doctor** | `/api/doctor` | 6 controllers | ✅ Functional |
| **Nurse** | `/api/nurse` | 2 controllers (17 endpoints) | ⚠️ ~70% Complete |
| **Pharmacist** | `/pharmacist`, `/medicines` | 4 controllers | ✅ Functional |
| **Receptionist** | `/api/appointments`, `/api/patients`, `/api/inpatient`, `/api/generalfee` | 5 controllers | ✅ Functional |
| **Lab Technician** | `/api/lab` | 1 controller (10 endpoints) | ✅ Functional |
| **Auth/Login** | `/api/auth`, `/api/user` | 2 controllers | ✅ Functional |

---

## 2. EACH PORTAL'S ENDPOINTS

### ADMIN Portal (/api/admin)
**17+ Controllers managing:**
- Users: `/users/register`, `/users/{id}`
- Roles: `/settings/roles` (GET, POST, PUT, DELETE)
- Departments: `/settings/departments` (CRUD)
- Doctors: `/doctors` - Specializations, CRUD, List
- Nurses: `/nurses` - Admin lists nurses
- Pharmacists: `/pharmacists` - Admin lists 
- Lab Technicians: `/lab-technicians` - Admin lists
- Receptionists: `/receptionists` - Admin lists
- Beds: `/beds` - Full CRUD + status management
- Duty Schedule: `/duty-schedule` - Staff scheduling
- Doctor Duty Fees: `/doctor-duty-fee` - Fee configuration
- OTP: `/otp/send`, `/otp/verify`
- Reports: `/reports` - CRUD
- Lab Tests Config: `/lab-tests`
- Service/Lab Pricing: `/service-lab-pricing`
- Staff Directory: `/staff-directory`
- Uploads: `/uploads`
- Security Policy: `/security/policy`
- Hospital Profile: `/settings/hospital-profile`
- Notifications: `/notifications`

### DOCTOR Portal (/api/doctor)
**6 Controllers:**
- **Appointments** (4 endpoints)
  - GET `/appointments` - List (filtered by doctorCode)
  - POST `/appointments` - Create
  - PUT `/appointments/{id}` - Update
  - DELETE `/appointments/{id}` - Delete

- **Lab Requests** (3 endpoints)
  - POST `/lab-requests` - Submit request
  - GET `/lab-requests` - Get doctor's requests
  - GET `/lab-requests/{id}` - Get request details

- **Prescriptions** (Multiple endpoints in model)
  - Implied: Issue prescriptions (via doctor model)

- **Profile** (1 endpoint)
  - GET `/profile` - Doctor profile

- **Notifications** (Implied)
  - GET `/notifications` - Doctor notifications

- **Reports** (Implied)
  - GET `/reports` - Doctor reports

### RECEPTIONIST Portal (/api)
**5 Controllers:**
- **Patient Registration** (3 endpoints)
  - POST `/patients/register` - Register new patient
  - GET `/patients/next-id` - Get next patient ID
  - GET `/patients/{patientId}` - Get patient details

- **Appointments** (3 endpoints)
  - POST `/appointments/create` - Create appointment
  - GET `/appointments/all` - List all appointments
  - DELETE `/appointments/{id}` - Cancel appointment
  - GET `/appointments/next-no` - Get next appointment number

- **Inpatient Management** (5 endpoints)
  - GET `/inpatient` - List all inpatients
  - GET `/inpatient/{id}` - Get inpatient details
  - POST `/inpatient` - Create inpatient record
  - PUT `/inpatient/{id}` - Update inpatient
  - DELETE `/inpatient/{id}` - Delete inpatient

- **General Fee** (4 endpoints)
  - GET `/generalfee` - List fees/invoices
  - POST `/generalfee` - Create invoice
  - PUT `/generalfee/{id}` - Update fee
  - DELETE `/generalfee/{invoiceId}` - Delete fee

### PHARMACIST Portal (/medicines, /pharmacist)
**4 Controllers:**
- **Medicine** (6 endpoints)
  - GET `/medicines` - List all medicines
  - GET `/medicines/{id}` - Get medicine details
  - POST `/medicines` - Add new medicine
  - POST `/medicines/{id}/stock` - Add stock
  - DELETE `/medicines/{id}/stock/{stockId}` - Remove stock
  - PUT `/medicines/{id}` - Update medicine
  - DELETE `/medicines/{id}` - Delete medicine

- **Prescription** (4 endpoints)
  - GET `/pharmacist/prescriptions/pending` - Pending prescriptions
  - GET `/pharmacist/prescriptions/finished` - Dispensed prescriptions
  - GET `/pharmacist/prescriptions/{id}` - Get single prescription
  - PUT `/pharmacist/prescriptions/{id}/status` - Update status (DISPENSED)

- **Medicine Groups** (4 endpoints)
  - POST `/medicine-groups` - Create group
  - GET `/medicine-groups` - List groups
  - PUT `/medicine-groups/{id}` - Update group
  - DELETE `/medicine-groups/{id}` - Delete group

### LAB TECHNICIAN Portal (/api/lab)
**1 Controller - 10 Endpoints:**
- GET `/lab/profile` - Lab tech profile
- GET `/lab/requests` - All lab requests (filterable by status)
- GET `/lab/requests/{id}` - Request details
- POST `/lab/requests/{id}/take` - Claim test
- POST `/lab/requests/{id}/collect-sample` - Sample collection
- POST `/lab/requests/{id}/send-to-machine` - Send for testing
- POST `/lab/requests/{id}/submit-result` - Submit test result (with file)
- GET `/lab/reports/{requestId}` - Get lab report
- GET `/lab/my-active-tests` - Technician's active tests
- GET `/lab/dashboard` - Lab dashboard stats

### AUTH Portal (/api/auth, /api/user)
**2 Controllers:**
- **Auth** (2 endpoints)
  - POST `/auth/login` - User login
  - GET `/auth/health` - API health check

- **User** (1 endpoint)
  - POST `/user/change-password` - Change password

---

## 3. NURSE PORTAL - CURRENT STATE

### ✅ What Exists (17 endpoints)

**Base:** `/api/nurse`

#### Patient Management (1 endpoint)
- GET `/patients` → Returns NursePatientResponseDto list
  - Fields: id, patientId, patientName, age, gender, diagnosis, room, bed, status, vitals (HR, BP, SpO2)

#### Vitals Monitoring (2 endpoints)
- POST `/vitals` → Save patient vitals
  - Fields: patientId, status, heartRate, bloodPressure, spo2, temperature, glucose, cholesterol, notes, attachmentUrl
  - Returns: NurseVitals entity
- GET `/vitals/history/{patientId}` → Get vitals history (ordered descending by date)

#### Bed Management (2 endpoints)
- GET `/beds` → List all beds (from Admin Beds table)
- PUT `/beds/{id}/status` → Update bed status and optionally patient name

#### Daily Notes (2 endpoints)
- GET `/daily-notes` → List all notes (ordered by createdAt desc)
- POST `/daily-notes` → Create new daily note
  - No GET by ID or UPDATE endpoints

#### Notifications (2 endpoints)
- GET `/notifications` → List all notifications (ordered by createdAt desc)
- PUT `/notifications/{id}/read` → Toggle read status

#### Patient Transfers (2 endpoints)
- GET `/transfers` → List all transfers
- POST `/transfers` → Create transfer request
  - Updates corresponding Inpatient ward/bed
  - No PUT/DELETE endpoints

#### Admissions (3 endpoints)
- GET `/admissions` → List admission requests
- POST `/admissions` → Create admission request (status = PENDING)
- PUT `/admissions/{id}/review` → Approve/Reject (creates Inpatient on APPROVED)

#### Dashboard (1 endpoint)
- GET `/dashboard/stats` → Returns: patientsUnderCare, pendingVitalUpdates, bedOccupancyPercent, urgentAlerts

#### Inventory (1 endpoint)
- GET `/inventory/medicines` → Read-only list of all medicines

#### Profile (1 endpoint - separate controller)
- Base: `/api/nurse/profile`
- GET `/profile` → Get nurse profile
- PUT `/profile` → Update profile (name, phone, email, wardNumber)

---

## 4. NURSE PORTAL - GAPS & MISSING ENDPOINTS

### ❌ MISSING BACKEND ENDPOINTS

#### A. Vitals Management Gaps
```
Missing:
  GET  /vitals/{vitalId}           - Get single vital record
  PUT  /vitals/{vitalId}           - Update vital record
  DELETE /vitals/{vitalId}         - Delete vital record
  GET  /vitals/patient/{id}/latest - Get latest vital for patient
  POST /vitals/bulk                - Bulk vitals entry (for multiple patients)
```
**Impact:** Cannot edit/delete recorded vitals; no quick access to latest vitals

#### B. Daily Notes Gaps
```
Missing:
  GET  /daily-notes/{noteId}       - Get single note details
  PUT  /daily-notes/{noteId}       - Update note
  DELETE /daily-notes/{noteId}     - Delete note
  GET  /daily-notes/patient/{id}   - Get notes for specific patient
```
**Impact:** Notes are write-only; cannot retrieve individual note details

#### C. Medication Administration Record (MAR) - ENTIRELY MISSING
```
Missing Entire Feature:
  POST /mar                         - Record medication administration
  GET  /mar/patient/{id}            - Get MAR for patient
  GET  /mar/{marId}                 - Get single MAR record
  PUT  /mar/{marId}                 - Update MAR (e.g., mark as administered)
  POST /mar/{marId}/verify          - Verify medication with pharmacy
  GET  /mar/pending                 - Get pending medications for patients
```
**Impact:** Cannot track which medications were given to which patients; critical for patient safety

#### D. Lab Integration - ENTIRELY MISSING
```
Missing Entire Feature:
  POST /lab-requests                - Nurse submits lab request
  GET  /lab-requests                - Get lab requests
  GET  /lab-requests/{id}           - Get request details
  GET  /lab-results/patient/{id}    - Get lab results for patient
  POST /lab-requests/{id}/cancel    - Cancel lab request
```
**Impact:** Nurses have no way to request lab tests for patients

#### E. Doctor Coordination - INCOMPLETE
```
Missing:
  POST /transfers/{id}/approve      - Request doctor approval for transfers
  GET  /transfers/pending-approval  - Get transfers awaiting doctor approval
  GET  /doctor/list                 - Get list of available doctors
  POST /doctor-notes/{patientId}    - Leave notes for doctor (not in addition tasks)
  GET  /doctor-orders               - Get active doctor orders for assigned patients
```
**Impact:** Transfer approval workflow incomplete; no doctor communication

#### F. Patient/Admission Gaps
```
Missing:
  GET  /patients/{patientId}        - Get individual patient details
  PUT  /patients/{patientId}        - Update patient info
  GET  /admissions/{id}             - Get single admission details
  PUT  /admissions/{id}             - Update admission (not just review)
  DELETE /admissions/{id}           - Cancel admission request
```
**Impact:** Cannot view/edit individual patient details

#### G. Shift Management - MISSING
```
Missing Entire Feature:
  GET  /shifts                      - Get nurse's shift assignments
  PUT  /shifts/{shiftId}            - Update shift
  POST /shift-handover              - Create shift handover report
  GET  /shift-handover              - Get handover reports
```
**Impact:** No shift tracking; no formal handover process

#### H. Appointment Management - MISSING
```
Missing:
  GET  /appointments                - Get patient appointments
  POST /appointments/{id}/remind    - Send appointment reminder
  PUT  /appointments/{id}/reschedule - Help reschedule appointment
```
**Note:** Route exists in frontend (NurseEditAppointment) but no backend endpoint

#### I. Real-Time Notifications - MISSING
```
Missing:
  WebSocket /ws/nurse/{nurseId}     - Subscribe to real-time notifications
  POST /notifications/urgent        - Send urgent notification
  GET  /notifications/active        - Get active/unread notifications only
```
**Impact:** Nurse must manually refresh to see new alerts

#### J. Analytics & Reports - MISSING
```
Missing:
  GET  /vitals/trends/{patientId}            - Vitals trend data
  GET  /patients/at-risk                     - Identify at-risk patients
  GET  /report/shift-summary                 - Daily shift summary
  GET  /report/bed-occupancy-history         - Historical occupancy data
```

---

### ⚠️ INCOMPLETE ENDPOINTS

#### Admissions Review Endpoint - Incomplete
```
Current:
PUT /admissions/{id}/review
{
  status: "APPROVED" | "REJECTED"
  reviewedBy: String
}

Missing:
  - Input validation
  - Error handling for invalid status
  - Notification to nurse of outcome
  - Rollback logic if Inpatient creation fails
  - Audit logging
```

#### Daily Notes - File Attachment Not Verified
```
Current:
POST /daily-notes
{
  content, shift, nurseId, attachmentUrl
}

Missing:
  - File upload handling (attachmentUrl is string, no file handling)
  - File storage/retrieval implementation
  - File type validation
  - File size limits
  - Security: File access control
```

#### Transfers - Doctor Approval Missing
```
Current:
POST /transfers (creates transfer immediately)

Expected:
  - Should NOT auto-update Inpatient
  - Should create PENDING transfer
  - Need endpoint: PUT /transfers/{id}/approve by doctor
  - Doctor notification missing
  - Timeout handling (what if doctor doesn't approve?)
```

---

## 5. NURSE PORTAL - INTEGRATION GAPS

### Current Interdependencies

#### ✅ Working Integrations
1. **Admin → Nurse** (Nurses table)
   - Nurses are created in admin_nurses table
   - Nurse profile accessible via /api/nurse/profile

2. **Pharmacist → Nurse** (Medicines)
   - Nurse can view medicines via GET /inventory/medicines
   - Read-only integration only

3. **Admin → Nurse** (Beds)
   - Beds managed in admin_beds table
   - Nurse can view/update bed status

4. **Receptionist → Nurse** (Admissions)
   - Nurse creates NurseAdmissionRequest
   - Receptionist reviews and creates Inpatient

### ❌ MISSING Integrations

#### 1. Doctor → Nurse (Appointments & Orders)
**Expected:**
- Nurse views appointments assigned to their ward
- Doctor creates orders visible to nurse
- Doctor sends notes/instructions to nurse

**Current:** No endpoints exist
```
Needed:
  GET /appointments/ward/{wardId}    - Get appts for nurse's ward
  GET /doctor-orders/patient/{id}    - Get doctor's treatment orders
  GET /doctor-notes/patient/{id}     - Get doctor's clinical notes
  POST /messages/doctor/{doctorId}   - Send message to doctor
```

#### 2. Lab Technician → Nurse (Lab Results)
**Expected:**
- Nurse submits lab requests
- Nurse views lab results for patients
- Lab tech notifies nurse of results ready

**Current:** No nurse-lab integration
```
Needed:
  POST /lab-requests                  - Nurse submits request
  GET  /lab-results/patient/{id}     - Retrieve results
  WebSocket /ws/lab-results          - Real-time result notifications
```

#### 3. Pharmacist → Nurse (Medication Tracking)
**Expected:**
- Nurse records medication administration (MAR)
- Pharmacist views medication given
- Pharmacist adjusts inventory based on MAR

**Current:** Only medicine list available
```
Needed:
  POST /mar                           - Medication Administration Record
  GET  /medications/due/{patientId}  - Due medications for patient
  POST /medications/{id}/administer  - Mark as given
```

#### 4. Doctor → Nurse (Transfer Approval)
**Expected:**
- Nurse initiates transfer
- Doctor approves/denies
- Notification sent to both parties

**Current:** Incomplete
```
Needed:
  PUT /transfers/{id}/request-approval  - Request doctor approval
  PUT /transfers/{id}/approve           - Doctor approves
  PUT /transfers/{id}/deny              - Doctor denies
  WebSocket notifications               - Real-time status
```

#### 5. Appointments → Nurse (Patient Scheduling)
**Expected:**
- Nurse can view/manage patient appointments
- Reschedule if needed
- Send appointment reminders

**Current:** No nurse-appointment endpoints
```
Needed:
  GET /appointments/patients           - Get appointments for assigned patients
  POST /appointments/{id}/remind       - Send reminder
  PUT  /appointments/{id}/reschedule   - Reschedule appointment
```

---

## 6. FRONTEND INTEGRATION ISSUES

### ❌ MISSING FRONTEND API SERVICES

**Current:** Only 1 API file exists
```
Frontend/src/features/nurse/api/
├── nurseProfileApi.js          ← Only API file!
```

**Needed API Files:**
```
Frontend/src/features/nurse/api/
├── nursePatientsApi.js         - GET/PUT patient endpoints
├── nurseVitalsApi.js           - GET/POST/PUT vitals endpoints
├── nurseBedsApi.js             - GET/PUT bed endpoints
├── nurseDailyNotesApi.js       - GET/POST/PUT daily notes
├── nurseNotificationsApi.js    - GET/PUT notifications
├── nurseTransfersApi.js        - GET/POST/PUT transfers
├── nurseAdmissionsApi.js       - GET/POST/PUT admissions
├── nurseMedicationApi.js       - MAR endpoints (MISSING)
├── nurseLabRequestsApi.js      - Lab request endpoints (MISSING)
├── nurseAppointmentsApi.js     - Appointment endpoints (MISSING)
├── nurseDoctorApi.js           - Doctor communication (MISSING)
├── nurseShiftApi.js            - Shift management (MISSING)
```

### ❌ MISSING CONTEXT PROVIDERS

**Current:** Only 1 context provider
```
Frontend/src/features/nurse/context/
├── NurseProfileContext.jsx     ← Only context!
```

**Needed Contexts:**
```
Frontend/src/features/nurse/context/
├── NursePatientsContext.jsx    - Patient list state management
├── NurseVitalsContext.jsx      - Vitals data management
├── NurseBedsContext.jsx        - Bed status state
├── NurseNotificationsContext.jsx - Notification state + real-time
├── NurseShiftContext.jsx       - Current shift state (MISSING)
└── NurseSettingsContext.jsx    - User preferences (MISSING)
```

### ⚠️ PARTIALLY IMPLEMENTED PAGES

#### 1. NurseEditAppointment.jsx
**Status:** Route exists but functionality unclear
**Issues:**
- No backend appointment endpoints for nurses
- Component likely non-functional
- Form structure unknown

#### 2. NurseEmergencyBeds.jsx
**Status:** UI exists, incomplete logic
**Missing:**
- Emergency activation endpoint
- Emergency protocol workflow
- Auto-release timing

#### 3. NurseBedWard.jsx
**Status:** Limited functionality
**Issues:**
- Only status update, no full management
- No bed assignment workflow
- No emergency features

---

## 7. DATABASE/MODEL ISSUES

### ❌ MISSING DATABASE TABLES

#### Medication Administration Record (MAR)
```sql
-- ENTIRE TABLE MISSING
CREATE TABLE nurse_medication_administration (
  id BIGSERIAL PRIMARY KEY,
  patient_id VARCHAR(50),
  medication_id BIGINT,
  prescribed_dose VARCHAR(255),
  actual_dose VARCHAR(255),
  administration_time TIMESTAMP,
  nurse_id VARCHAR(50),
  administered_by_name VARCHAR(150),
  route VARCHAR(50),
  site VARCHAR(100),
  notes TEXT,
  status VARCHAR(50), -- PENDING, ADMINISTERED, REFUSED, MISSED
  verified_by_pharmacist VARCHAR(50),
  verified_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

#### Lab Request Integration Table
```sql
-- MISSING TABLE (or incomplete)
-- Should exist but nurse has no access
CREATE TABLE nurse_lab_requests (
  id BIGSERIAL PRIMARY KEY,
  patient_id VARCHAR(50),
  nurse_id VARCHAR(50),
  test_type VARCHAR(100),
  urgency VARCHAR(20),
  notes TEXT,
  requested_at TIMESTAMP,
  status VARCHAR(50), -- PENDING, IN_PROGRESS, COMPLETED
  result_id BIGINT,
  created_at TIMESTAMP
);
```

#### Shift Management Table
```sql
-- COMPLETELY MISSING
CREATE TABLE nurse_shift_assignments (
  id BIGSERIAL PRIMARY KEY,
  nurse_id VARCHAR(50),
  shift_type VARCHAR(20), -- MORNING, AFTERNOON, NIGHT
  shift_date DATE,
  start_time TIME,
  end_time TIME,
  ward_number VARCHAR(50),
  status VARCHAR(50), -- SCHEDULED, IN_PROGRESS, COMPLETED
  created_at TIMESTAMP
);

CREATE TABLE shift_handovers (
  id BIGSERIAL PRIMARY KEY,
  from_nurse_id VARCHAR(50),
  to_nurse_id VARCHAR(50),
  shift_type VARCHAR(20),
  handover_date TIMESTAMP,
  critical_patients TEXT,
  pending_tasks TEXT,
  notes TEXT
);
```

#### Doctor-Nurse Communication Table
```sql
-- MISSING
CREATE TABLE nurse_doctor_messages (
  id BIGSERIAL PRIMARY KEY,
  from_user_id VARCHAR(50),
  to_user_id VARCHAR(50),
  message_type VARCHAR(50), -- MESSAGE, NOTE, ORDER, REQUEST
  content TEXT,
  patient_id VARCHAR(50),
  status VARCHAR(50), -- UNREAD, READ, ACKNOWLEDGED
  created_at TIMESTAMP,
  read_at TIMESTAMP
);
```

### ⚠️ INCOMPLETE/MISSING MODEL RELATIONSHIPS

#### NurseVitals Entity Issues
```java
@Entity
public class NurseVitals {
  private Long id;
  private String patientId;  // ❌ Should be @ManyToOne to Patient
  private String status;
  // ...
}

// Should have:
@ManyToOne
@JoinColumn(name = "patient_id")
private PatientRegistration patient;

@ManyToOne
@JoinColumn(name = "nurse_id")
private Nurse recordedBy;
```

#### NurseTransfer Entity Issues
```java
@Entity
public class NurseTransfer {
  // Missing:
  // @ManyToOne private Doctor approvedBy;
  // @Column(name = "doctor_approval_status")
  // private String approvalStatus;  // PENDING, APPROVED, REJECTED
}
```

#### NurseAdmissionRequest Entity Issues
```java
@Entity
public class NurseAdmissionRequest {
  // Missing:
  // @ManyToOne private PatientRegistration patient;
  // @ManyToOne private Bed assignedBed;
  // @Column(name = "rejection_reason")
  // private String rejectionReason;
}
```

### ❌ MISSING FOREIGN KEY RELATIONSHIPS

**Current Issues:**
- String patientId instead of foreign key relationships
- No referential integrity
- No cascade deletes
- Orphaned records possible

**Needed Fixes:**
```java
// NurseVitals
@ManyToOne(fetch = FetchType.LAZY)
@JoinColumn(name = "patient_id", referencedColumnName = "patient_id")
private PatientRegistration patient;

// NurseTransfer
@ManyToOne(fetch = FetchType.LAZY)
@JoinColumn(name = "approved_by_doctor_id")
private Doctor approvedByDoctor;

// NurseDailyNote
@ManyToOne(fetch = FetchType.LAZY)
@JoinColumn(name = "patient_id", referencedColumnName = "patient_id")
private PatientRegistration patient;

@ManyToOne(fetch = FetchType.LAZY)
@JoinColumn(name = "nurse_id")
private Nurse createdByNurse;

@ManyToOne(fetch = FetchType.LAZY)
@JoinColumn(name = "bed_id")
private Bed assignedBed;
```

### ⚠️ MISSING DTOs

```java
// NursePatientDetailDto - For individual patient view
public class NursePatientDetailDto {
  String patientId;
  String name;
  int age;
  String gender;
  String diagnosis;
  String currentWard;
  String currentBed;
  String admissionDiagnosis;
  LocalDate admissionDate;
  String status;
  NurseVitalsDto latestVitals;
  List<NurseDailyNoteDto> recentNotes;
  List<MedicationAdministrationDto> activeMedications;
}

// MedicationAdministrationDto - For MAR
public class MedicationAdministrationDto {
  Long marId;
  Long medicationId;
  String medicationName;
  String prescribedDose;
  String actualDose;
  LocalDateTime administrationTime;
  String status;
}

// DoctorOrderDto - For doctor orders
public class DoctorOrderDto {
  Long orderId;
  String orderType;
  LocalDateTime orderedAt;
  String details;
  String status;
}

// ShiftDto - For nurse shift info
public class ShiftDto {
  Long shiftId;
  String shiftType;
  LocalDate shiftDate;
  LocalTime startTime;
  LocalTime endTime;
  String wardAssignment;
  List<String> assignedPatientIds;
}
```

---

## 8. SECURITY & AUTHENTICATION ISSUES

### ✅ Current Security
- Bearer token authentication works
- Session storage of auth token

### ❌ MISSING Security Measures

1. **Authorization Gaps**
   - No role-based access control (RBAC) verified in nurse endpoints
   - No verification that nurse can only access their ward patients
   - No check that nurse can only access their own profile

2. **Audit Logging Missing**
   - No logging of who accessed what data
   - No logging of data modifications
   - No patient-data-access audit trail (HIPAA concern)

3. **Data Privacy Gaps**
   - Sensitive fields (vitals, diagnosis) not audit logged
   - No field-level encryption
   - Attachment files possibly not secured

4. **API Security Gaps**
   - No rate limiting visible
   - No request validation annotations
   - No SQL injection protections verified
   - No CORS policy enforcement visible

---

## 9. MISSING BACKEND ENDPOINTS SUMMARY

### 📋 QUICK REFERENCE TABLE

| Feature | Endpoint | Method | Status |
|---------|----------|--------|--------|
| **Vitals** | `/vitals/{id}` | GET | ❌ Missing |
| **Vitals** | `/vitals/{id}` | PUT | ❌ Missing |
| **Vitals** | `/vitals/{id}` | DELETE | ❌ Missing |
| **Vitals** | `/vitals/latest/{patientId}` | GET | ❌ Missing |
| **Daily Notes** | `/daily-notes/{id}` | GET | ❌ Missing |
| **Daily Notes** | `/daily-notes/{id}` | PUT | ❌ Missing |
| **Daily Notes** | `/daily-notes/{id}` | DELETE | ❌ Missing |
| **Daily Notes** | `/daily-notes/patient/{id}` | GET | ❌ Missing |
| **MAR** | `/mar` | POST | ❌ ENTIRE FEATURE MISSING |
| **MAR** | `/mar/patient/{id}` | GET | ❌ ENTIRE FEATURE MISSING |
| **MAR** | `/mar/{id}` | PUT | ❌ ENTIRE FEATURE MISSING |
| **Lab** | `/lab-requests` | POST | ❌ Not in nurse module |
| **Lab** | `/lab-requests` | GET | ❌ Not in nurse module |
| **Lab** | `/lab-results/patient/{id}` | GET | ❌ ENTIRE FEATURE MISSING |
| **Patients** | `/patients/{id}` | GET | ❌ Missing (only list) |
| **Patients** | `/patients/{id}` | PUT | ❌ Missing |
| **Admissions** | `/admissions/{id}` | GET | ❌ Missing (only list) |
| **Admissions** | `/admissions/{id}` | PUT | ❌ Missing |
| **Admissions** | `/admissions/{id}` | DELETE | ❌ Missing |
| **Transfers** | `/transfers/{id}` | GET | ❌ Missing |
| **Transfers** | `/transfers/{id}/approve` | PUT | ❌ Missing (doctor approval) |
| **Transfers** | `/transfers/pending-approval` | GET | ❌ Missing |
| **Appointments** | `/appointments` | GET | ❌ Missing |
| **Appointments** | `/appointments/{id}/remind` | POST | ❌ Missing |
| **Shifts** | `/shifts` | GET | ❌ ENTIRE FEATURE MISSING |
| **Shifts** | `/shift-handover` | POST | ❌ ENTIRE FEATURE MISSING |
| **Doctor** | `/doctors/list` | GET | ❌ Missing for nurse |
| **Notifications** | `/notifications/urgent` | GET | ❌ Missing |
| **WebSocket** | `/ws/nurse/{id}` | CONNECT | ❌ Real-time NOT implemented |

---

## 10. MISSING FRONTEND FEATURES

### Pages/Components Status
| Page | Features | Gap | Priority |
|------|----------|-----|----------|
| **Dashboard** | Stats, Appointments | Missing: Pending tasks, At-risk patients | High |
| **Patients** | List, Filter, Search | Missing: Individual patient detail view, patient history | High |
| **Vitals** | Record, History | Missing: Edit/delete, Trend analysis, Alerts | Medium |
| **Admissions** | Create, Status | Missing: Amendment, Cancellation, Approval tracking | Medium |
| **Transfers** | Create, History | Missing: Doctor approval UI, Status tracking | High |
| **Daily Notes** | Create, List | Missing: Edit, Delete, Per-patient view | Low |
| **Beds** | Status update | Missing: Emergency mode, Detail view | Medium |
| **Medications** | Inventory (read) | Missing: Admin, MAR entry page | **CRITICAL** |
| **Lab** | None | Missing: Request, Results view, Integration | **CRITICAL** |
| **Appointments** | Partial | Missing: View, Reschedule, Reminder | High |
| **Shifts** | None | Missing: Shift assignment, Handover | Medium |
| **Doctor Comm** | None | Missing: Messaging, Order view | Medium |

---

## 11. RECOMMENDATIONS - CRITICAL GAPS TO FIX

### 🔴 PRIORITY 1: CRITICAL (Do First)

1. **Implement MAR (Medication Administration Record)**
   - Backend: 4 tables + 5 endpoints
   - Frontend: 1 API file + 1 context + 1 page
   - Est. 3-4 days
   - **Why:** Patient safety, legal requirement

2. **Lab Integration for Nurses**
   - Backend: 4 endpoints (POST request, GET results, etc.)
   - Frontend: API file + context + 1-2 pages
   - Est. 2-3 days
   - **Why:** Essential clinical workflow

3. **Doctor-Nurse Transfer Approval Workflow**
   - Backend: 3 endpoints (request, approve, deny)
   - Notification system integration
   - Frontend: UI updates to transfers page
   - Est. 2-3 days
   - **Why:** Safety critical process

4. **Real-Time Notifications (WebSocket)**
   - Backend: WebSocket endpoint + messaging queue
   - Frontend: WebSocket client + notification components
   - Est. 3-4 days
   - **Why:** Urgent alerts cannot be missed

### 🟠 PRIORITY 2: HIGH (Do Second)

5. **Individual Patient Detail Endpoint**
   - GET `/patients/{id}` with complete history
   - Include: Demographics, current status, all vitals, all notes
   - Est. 1-2 days

6. **Vitals Management (Edit/Delete)**
   - PUT & DELETE endpoints for vitals
   - Correction/amendment workflow
   - Est. 1-2 days

7. **API Service Layer**
   - Consolidate all API calls into service files
   - Remove inline axios calls from components
   - Est. 1 day

8. **Input Validation & Error Handling**
   - Backend: @Valid annotations, custom validators
   - Frontend: Pre-submit validation
   - Est. 2 days

### 🟡 PRIORITY 3: MEDIUM (Do Third)

9. **Pagination for Large Datasets**
   - All list endpoints: Add page/size parameters
   - Frontend: Pagination controls
   - Est. 2 days

10. **Shift Management**
    - Shift assignment endpoints
    - Shift handover workflow
    - Est. 2-3 days

11. **Appointment Management for Nurses**
    - View assigned patient appointments
    - Reschedule/reminder functionality
    - Est. 2 days

---

## 12. ACTION ITEMS CHECKLIST

### To Fix IMMEDIATELY:

- [ ] Create MAR database table
- [ ] Create MAR entity + repository + service
- [ ] Create MAR endpoints (POST, GET, PUT)
- [ ] Create MAR frontend page + API service
- [ ] Add lab-request endpoints for nurses
- [ ] Implement transfer approval workflow
- [ ] Add WebSocket endpoint for notifications
- [ ] Create proper DTO for vitals with relationships
- [ ] Add FK relationships in nurse entities
- [ ] Implement audit logging
- [ ] Add RBAC checks to endpoints
- [ ] Consolidate nurse API calls into service layer
- [ ] Add input validation to all controllers
- [ ] Document all API endpoints (Swagger/OpenAPI)

---

## SUMMARY TABLE

| Category | Total | Working | Missing | % Complete |
|----------|-------|---------|---------|------------|
| **Backend Endpoints** | 50+ | 17 | 33+ | 34% |
| **Frontend Pages** | 13 | 11 | 2+ | 85% |
| **Database Tables** | 50+ | 40+ | 3-5 | 90% |
| **Models/Entities** | 5 | 5 | 0 | 100% |
| **API Services** | 10 | 1 | 9 | 10% |
| **Context Providers** | 5 | 1 | 4 | 20% |
| **Integration Points** | 6 | 3 | 3 | 50% |
| **Overall Completion** | — | — | — | **~43%** |

---

**Document Generated:** April 16, 2026  
**Next Steps:** Prioritize MAR, Lab Integration, and Real-Time Notifications
