# 🚀 QUICK START - Nurse Portal Testing

## 📍 Current Status
- ✅ Backend: Running on http://localhost:8080
- ✅ Frontend: Running on http://localhost:5173
- ✅ Nurse Portal: http://localhost:5173/nurse
- ✅ Database: Connected (PostgreSQL)

---

## 🎯 Testing Sequence (Follow This Order)

### 1️⃣ **Login as Admin** (5 min)
```
URL: http://localhost:5173/login
Username: admin
Password: password
Expected: Admin dashboard loads
```

### 2️⃣ **Add Nurse User** (5 min)
```
Go to: Admin → List Nurses → Add Nurse
OR Direct: http://localhost:5173/admin/add-user?role=Nurse

Fill Form:
- Name: Nurse Priya Sharma
- NIC: 1998756543
- DOB: 1998-03-15
- Phone: +94 717234567
- Email: nurse.priya@hospital.com
- Ward: General Ward

Click: Create Nurse Account
Save: Username & Password shown in confirmation
```

### 3️⃣ **Add Doctor User** (5 min)
```
Go to: Admin → List Doctors → Add Doctor
OR Direct: http://localhost:5173/admin/add-user?role=Doctor

Fill Form:
- Name: Dr. Rajesh Kumar
- NIC: 1995654321
- DOB: 1995-06-20
- Phone: +94 777654321
- Email: dr.rajesh@hospital.com
- Specialization: Cardiology
- License: LIC-2024-001
- Ward: Cardiology Ward

Click: Create Doctor Account
Save: Username & Password
```

### 4️⃣ **Add Receptionist User** (5 min)
```
URL: http://localhost:5173/admin/add-user?role=Receptionist

Fill Form:
- Name: Receptionist Anjali
- NIC: 1999876543
- DOB: 1999-08-10
- Phone: +94 710234567
- Email: receptionist.anjali@hospital.com

Click: Create Receptionist Account
Save: Username & Password
```

### 5️⃣ **Add Patients** (10 min)
```
Login as Receptionist:
URL: http://localhost:5173/login
Username: receptionist.anjali
Password: (use saved password)

Go to: Receptionist Portal → Patient Registration

Add 3 Patients:

PATIENT 1:
- Name: Rajesh Patel
- Age: 45
- Gender: Male
- Contact: 9876543210
- Blood Type: O+

PATIENT 2:
- Name: Priya Sharma
- Age: 32
- Gender: Female
- Contact: 9123456789
- Blood Type: B+

PATIENT 3:
- Name: Vikram Singh
- Age: 58
- Gender: Male
- Contact: 8765432109
- Blood Type: A+

Note down Patient IDs: P001, P002, P003
```

### 6️⃣ **Add Wards & Beds** (10 min)
```
Login as Admin again

Go to: Admin → Ward Management

CREATE WARD 1:
- Name: General Ward
- Type: General
- Floor: 1st Floor
- Capacity: 20 beds
- Status: Active

ADD 5 BEDS TO GENERAL WARD:
- G101: Single, Available
- G102: Single, Available
- G103: Double, Available
- G104: Single, Available
- G105: Single, Available

CREATE WARD 2:
- Name: ICU Ward
- Type: ICU
- Floor: 2nd Floor
- Capacity: 10 beds

ADD 3 ICU BEDS:
- ICU-01: ICU, Available
- ICU-02: ICU, Available
- ICU-03: ICU, Occupied (for testing)
```

### 7️⃣ **Add Lab Services** (5 min)
```
Go to: Admin → Lab Settings → Service Pricing

ADD TESTS:
1. CBC001 - Complete Blood Count (500)
2. BS001 - Blood Sugar (300)
3. THY001 - Thyroid Profile (1200)
4. COVID001 - COVID-19 RT-PCR (800)
5. ECG001 - ECG (600)
```

### 8️⃣ **Login as Nurse** (2 min)
```
URL: http://localhost:5173/login
Username: nurse.priya
Password: (use saved password)

Expected: Nurse portal loads
URL: http://localhost:5173/nurse
```

### 9️⃣ **Admit Patients** (10 min)
```
Go to: Nurse Portal → Admissions

ADMIT PATIENT 1 (Rajesh Patel):
- Patient: P001 - Rajesh Patel
- Ward: General Ward
- Bed: G101
- Chief Complaint: High Fever, Cough
- Doctor: Dr. Rajesh Kumar
- Allergies: Penicillin

ADMIT PATIENT 2 (Priya Sharma):
- Patient: P002 - Priya Sharma
- Ward: General Ward
- Bed: G102
- Chief Complaint: Abdominal Pain
- Doctor: Dr. Rajesh Kumar
- Allergies: None

Click: Admit Patient (for both)
Expected: Success message, beds status updated
```

### 🔟 **Record Patient Vitals** (10 min)
```
Go to: Nurse Portal → Vitals → Add Vitals

FOR PATIENT P001 (Rajesh Patel):
- Temperature: 38.2°C
- Heart Rate: 92 bpm
- Blood Pressure: 138/88 mmHg
- Respiratory Rate: 22 breaths/min
- Oxygen Saturation: 96%
- Time: Current time

Click: Save Vitals
Expected: Success, data appears in history

Repeat for Patient P002:
- Temperature: 37.1°C
- Heart Rate: 78 bpm
- Blood Pressure: 120/80 mmHg
- Respiratory Rate: 16 breaths/min
- Oxygen Saturation: 98%
```

### 1️⃣1️⃣ **Add Daily Notes** (10 min)
```
Go to: Nurse Portal → Daily Notes

FOR PATIENT P001:
Patient: Rajesh Patel
Date: Today
Time: 14:30
Note: "Patient stable. Fever present (38.2°C). 
       Medication administered. Wound dressing changed. 
       No complications."
Status: Active

FOR PATIENT P002:
Patient: Priya Sharma
Date: Today
Time: 14:45
Note: "Patient responding well to treatment. 
       Abdominal pain reduced. Resting. 
       Fluid intake adequate."
Status: Active

Click: Save Note (for both)
```

### 1️⃣2️⃣ **Transfer Patient** (5 min)
```
Go to: Nurse Portal → Patient Transfer

FROM: Rajesh Patel (P001) in Bed G101
TO: Bed G103
REASON: Better accommodation
NOTES: Patient request for different room

Click: Request Transfer
Expected: Transfer successful, G101 now Available, G103 now Occupied
```

### 1️⃣3️⃣ **Verify Dashboard** (3 min)
```
Go to: Nurse Portal → Dashboard

Check these metrics:
✅ Total Patients: 2
✅ Occupied Beds: 2 (after transfer it's still 2)
✅ Available Beds: 3 (G101, G104, G105, ICU-01, ICU-02 = 3 in General)
✅ Recent Activities: Admissions, transfers, vitals
✅ All vitals displayed correctly
✅ Patient names and IDs correct
```

### 1️⃣4️⃣ **Test All Portal Features** (15 min)

**Check each route loads correctly:**
```
✅ /nurse - Dashboard
✅ /nurse/patients - Patient list
✅ /nurse/vitals - Vitals records
✅ /nurse/admissions - Admission details
✅ /nurse/beds - Bed status
✅ /nurse/daily-notes - Daily notes
✅ /nurse/emergency-beds - Emergency beds
✅ /nurse/notifications - Notifications
✅ /nurse/patient-transfer - Transfer history
✅ /nurse/settings - Nurse settings
✅ /nurse/inpatient-services - Services
```

---

## ✅ Final Verification Checklist

### Must-Have Working Features:
- [ ] All patients visible in Nurse Portal
- [ ] Vitals recorded and displayed correctly
- [ ] Daily notes saved with timestamps
- [ ] Bed status updates automatically
- [ ] Patient transfer working
- [ ] Dashboard shows correct metrics
- [ ] Notifications appearing
- [ ] No errors in console
- [ ] All pages load smoothly
- [ ] Data persists after refresh

### Database Data Verification:
- [ ] 3 patients in database (P001, P002, P003)
- [ ] 2 wards created (General, ICU)
- [ ] 8 beds total (5 General + 3 ICU)
- [ ] Vitals records exist for both patients
- [ ] Daily notes visible in database
- [ ] User accounts created correctly

---

## 🚨 If Something Doesn't Work:

### Issue: Page shows 404 error
```
Solution: Check if Vite dev server is running
Terminal: npm run dev (in Frontend folder)
```

### Issue: "Cannot get /api/..." errors
```
Solution: Check if backend is running
Terminal: java -jar target/Backend-0.0.1-SNAPSHOT.jar (in Backend folder)
```

### Issue: Database connection fails
```
Solution: Verify PostgreSQL is running
Check: Windows Services → PostgreSQL
Port: 5432
Database: hms_db
```

### Issue: Data not showing in Nurse Portal
```
Solution: 
1. Verify data was actually added (check previous steps)
2. Refresh the page
3. Check browser console for errors (F12)
4. Check backend logs for error messages
```

### Issue: Login fails
```
Solution:
1. Check username is exactly correct (case-sensitive)
2. Verify password is correct
3. Try logging out and back in
4. Clear browser cache
```

---

## 📞 Important URLs & Credentials

### Frontend URLs:
- Admin: http://localhost:5173/admin
- Nurse: http://localhost:5173/nurse
- Login: http://localhost:5173/login

### Backend:
- API Base: http://localhost:8080/api
- Health: http://localhost:8080/actuator/health

### Database:
- Host: localhost:5432
- DB: hms_db
- User: infera
- Password: 12345678

### Default Credentials:
- Admin Username: admin
- Admin Password: password

### Generated Credentials (save after creation):
- Nurse Username: nurse.priya
- Nurse Password: [shown in confirmation]
- Doctor Username: dr.rajesh
- Doctor Password: [shown in confirmation]
- Receptionist Username: receptionist.anjali
- Receptionist Password: [shown in confirmation]

---

## ⏱️ Estimated Time

| Step | Time |
|------|------|
| Login as Admin | 5 min |
| Add 3 Users | 15 min |
| Add 3 Patients | 10 min |
| Setup Wards/Beds | 10 min |
| Add Lab Services | 5 min |
| Login as Nurse | 2 min |
| Admit Patients | 10 min |
| Record Vitals | 10 min |
| Add Daily Notes | 10 min |
| Transfer Patient | 5 min |
| Verify Features | 18 min |
| **TOTAL** | **100 min (1.5-2 hours)** |

---

## 🎯 Success Criteria

The Nurse Portal is **100% PERFECT** when:

✅ All 13 components load without errors  
✅ All 13 routes are accessible  
✅ 2+ patients admitted and visible  
✅ Vitals recorded for each patient  
✅ Daily notes created for patients  
✅ Bed status updates on admission/transfer  
✅ Dashboard metrics accurate  
✅ No console errors  
✅ All data persists after refresh  
✅ Real-time updates working  

---

**Start Testing Now! 🚀**

Follow the steps in order above for best results.
