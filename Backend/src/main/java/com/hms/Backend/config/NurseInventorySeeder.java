package com.hms.Backend.config;

import com.hms.Backend.admin.model.Bed;
import com.hms.Backend.admin.model.Doctor;
import com.hms.Backend.admin.model.Nurse;
import com.hms.Backend.admin.model.NurseRoomAssignment;
import com.hms.Backend.admin.repository.BedRepository;
import com.hms.Backend.admin.repository.DoctorRepository;
import com.hms.Backend.admin.repository.NurseRepository;
import com.hms.Backend.admin.repository.NurseRoomAssignmentRepository;
import com.hms.Backend.login.model.User;
import com.hms.Backend.login.repository.UserRepository;
import com.hms.Backend.nurse.model.*;
import com.hms.Backend.nurse.repository.*;
import com.hms.Backend.receptionist.model.Inpatient;
import com.hms.Backend.receptionist.model.PatientRegistration;
import com.hms.Backend.receptionist.repository.InpatientRepository;
import com.hms.Backend.receptionist.repository.PatientRegistrationRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Component
@ConditionalOnProperty(prefix = "app.data.seed", name = "enabled", havingValue = "true", matchIfMissing = false)
@Order(10)
public class NurseInventorySeeder implements CommandLineRunner {

    @Autowired
    private NurseInventoryRepository inventoryRepository;

    @Autowired
    private NurseSupplyRequestRepository supplyRequestRepository;

    @Autowired
    private NurseRepository nurseRepository;

    @Autowired
    private DoctorRepository doctorRepository;

    @Autowired
    private BedRepository bedRepository;

    @Autowired
    private InpatientRepository inpatientRepository;

    @Autowired
    private PatientRegistrationRepository patientRegistrationRepository;

    @Autowired
    private NurseRoomAssignmentRepository nurseRoomAssignmentRepository;

    @Autowired
    private NurseVitalsRepository nurseVitalsRepository;

    @Autowired
    private NurseNotificationRepository nurseNotificationRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Override
    public void run(String... args) throws Exception {
        // 1. Seed Nurse & User Account
        if (nurseRepository.count() == 0) {
            System.out.println("Seeding Default Nurse...");
            Nurse nurse = new Nurse();
            nurse.setName("Anjali Perera");
            nurse.setNurseId("nurse");
            nurse.setStatus("Active");
            nurse.setWardNumber("Ward 4B");
            nurse.setEmail("nurse@hospital.com");
            nurse.setPhone("77 123 4567");
            nurse.setNic("199512345678");
            nurse.setDob("1995-10-15");
            nurse.setPhoneCode("+94");
            nurse.setProfilePic("https://images.unsplash.com/photo-1584515933487-779824d29309?w=200&h=200&fit=crop");
            nurseRepository.save(nurse);

            if (userRepository.findByUsername("nurse").isEmpty()) {
                User user = new User();
                user.setUsername("nurse");
                user.setPassword(passwordEncoder.encode("nurse"));
                user.setRole("NURSE");
                user.setFullName("Anjali Perera");
                user.setEnabled(true);
                userRepository.save(user);
            }
            System.out.println("Default Nurse seeded successfully!");
        }

        // 2. Seed Doctors
        if (doctorRepository.count() == 0) {
            System.out.println("Seeding Doctors for Nurse Portal...");
            seedDoctor("HMS-DOC-001", "Dr. Priya Nair", "Cardiology");
            seedDoctor("HMS-DOC-002", "Dr. Arjun Patel", "Internal Medicine");
            seedDoctor("HMS-DOC-003", "Dr. Marcus Thorne", "Attending Physician");
            seedDoctor("HMS-DOC-004", "Dr. Sarah Chen", "Medical Resident");
            seedDoctor("HMS-DOC-005", "Dr. Sarah Thompson", "Attending Physician");
            seedDoctor("HMS-DOC-006", "Dr. L. Miller", "Intensive Care");
            System.out.println("Doctors seeded successfully!");
        }

        // 3. Seed Patient Registrations (Outpatients)
        if (patientRegistrationRepository.count() == 0) {
            System.out.println("Seeding Patient Registrations...");
            // Fake patient registrations removed for production readiness
            System.out.println("Patient Registrations seeded!");
        }

        // 4. Seed Beds
        if (bedRepository.count() == 0) {
            System.out.println("Seeding Beds...");
            seedBed(101, null, "Available", "Dressing Department", "General", "Dressing Room");
            seedBed(102, null, "Available", "Dressing Department", "General", "Dressing Room");
            seedBed(103, null, "Available", "Dressing Department", "General", "Dressing Room");
            System.out.println("Beds seeded successfully!");
        }

        // 5. Seed Inpatients (Active Admitted Patients)
        if (inpatientRepository.count() == 0) {
            System.out.println("Seeding Inpatients...");
            // Fake inpatients removed for production readiness
            System.out.println("Inpatients seeded successfully!");
        }

        // 6. Seed Nurse Assignments for "nurse"
        if (nurseRoomAssignmentRepository.count() == 0) {
            System.out.println("Seeding Nurse Room Assignments...");
            // Fake nurse assignments removed for production readiness
            System.out.println("Nurse Assignments seeded!");
        }

        // 7. Seed Nurse Vitals
        if (nurseVitalsRepository.count() == 0) {
            System.out.println("Seeding Nurse Vitals...");
            seedVitals("PX-99289", "112", "145/92", "94%", "Critical", "Abnormal Vitals Detected: Tachycardia (112 BPM), BP 145/92.");
            seedVitals("PX-99284-01", "102", "145/92", "94%", "Critical", "Tachycardia detected during daily rounds.");
            seedVitals("PX-99286", "85", "130/85", "91%", "Post-Op Observation", "IV fluids infusing, monitor SpO2.");
            seedVitals("PX-99288", "68", "110/70", "99%", "Pending Discharge", "Patient is stable and ready for discharge check.");
            System.out.println("Vitals seeded!");
        }

        // 8. Seed Nurse Notifications (Communications)
        if (nurseNotificationRepository.count() == 0) {
            System.out.println("Seeding Nurse Notifications...");
            seedNotification("nurse", "Priya Nair", "ICU bed 4 patient status updated. Continue monitoring vitals.", true);
            seedNotification("nurse", "Arjun Patel", "Please review lab results for Room 418 and advise.", false);
            seedNotification("nurse", "System", "New STAT Lab Results available: Potassium 5.8 mEq/L (Critical High).", true);
            System.out.println("Notifications seeded!");
        }

        // 9. Seed Inventory (Original Logic)
        if (inventoryRepository.count() == 0) {
            System.out.println("Seeding Nurse Inventory...");
            seedInventoryItem("Nitrile Gloves (M)", "PPE", 120, 50, "Store Room A", "In Stock");
            seedInventoryItem("IV Set (Adult)", "Consumables", 35, 40, "Ward 402", "Low Stock");
            seedInventoryItem("Syringes 5ml", "Consumables", 28, 50, "Ward 402", "Low Stock");
            seedInventoryItem("Surgical Blade", "Equipment", 25, 5, "General Nursing Unit", "In Stock");
            seedInventoryItem("Portable Monitor", "Equipment", 3, 1, "General Nursing Unit", "In Stock");
            seedInventoryItem("Normal Saline 500ml", "Fluids", 12, 30, "Store Room B", "Critical");
            seedInventoryItem("Dressing Kit", "Consumables", 8, 20, "Ward 402", "Critical");
            System.out.println("Nurse Inventory seeded!");
        }

        // 10. Seed Supply Requests (Original Logic)
        if (supplyRequestRepository.count() == 0) {
            System.out.println("Seeding Supply Requests...");
            seedSupplyRequest("REQ-2025-076", "Nurse Anjali", "IV Set (Adult)", "Pending");
            seedSupplyRequest("REQ-2025-075", "Nurse Shamali", "Dressing Kit", "Pending");
            seedSupplyRequest("REQ-2025-074", "Nurse Prabha", "Nitrile Gloves", "Approved");
            seedSupplyRequest("REQ-2025-073", "Nurse Anjali", "Normal Saline", "Approved");
            seedSupplyRequest("REQ-2025-072", "Nurse Shamali", "Surgical Masks", "Ordered");
            System.out.println("Supply Requests seeded successfully!");
        }
    }

    private void seedDoctor(String doctorId, String name, String spec) {
        // nic, dob, phoneCode and licenseNumber are all declared @Column(nullable = false) on
        // Doctor, and nic/licenseNumber are additionally unique -- so they are derived from the
        // doctor id to stay distinct across the seeded rows. Without them the very first insert
        // fails on the not-null constraint and startup aborts against an empty database.
        String suffix = doctorId.substring(doctorId.lastIndexOf('-') + 1);

        Doctor d = new Doctor();
        d.setDoctorId(doctorId);
        d.setName(name);
        d.setSpecialization(spec);
        d.setStatus("Available");
        // phone must NOT repeat the dialling code -- the staff tables render "{phoneCode} {phone}",
        // so storing it in both fields displays as "+94 +94 77 123 4567".
        d.setPhoneCode("+94");
        d.setPhone("77 123 4567");
        d.setEmail(name.toLowerCase().replace(" ", "") + "@hospital.com");
        d.setNic("1985" + suffix + "1234V");
        d.setDob("1985-01-01");
        d.setLicenseNumber("SLMC-" + suffix);
        doctorRepository.save(d);
    }

    private void seedRegistration(String pId, String name, String gender, int age, String dob) {
        PatientRegistration r = new PatientRegistration();
        r.setPatientId(pId);
        r.setName(name);
        r.setGender(gender);
        r.setAge(age);
        r.setNic(String.valueOf(System.currentTimeMillis()).substring(0, 9) + "V");
        patientRegistrationRepository.save(r);
    }

    private void seedBed(int number, String patient, String status, String ward, String type, String category) {
        Bed b = new Bed();
        b.setBedNumber(number);
        b.setPatientName(patient);
        b.setStatus(status);
        b.setWardUnit(ward);
        b.setRoomType(type);
        b.setRoomCategory(category);
        bedRepository.save(b);
    }

    private void seedInpatient(String pId, String name, String ward, String room, String diag, String admDate) {
        Inpatient i = new Inpatient();
        i.setPatientId(pId);
        i.setPatientName(name);
        i.setWard(ward);
        i.setRoom(room);
        i.setDiagnosis(diag);
        i.setAdmissionDate(admDate);
        i.setStatus("ADMITTED");
        inpatientRepository.save(i);
    }

    private void seedAssignment(String nurseId, int roomId, String roomNumber, String ward) {
        NurseRoomAssignment a = new NurseRoomAssignment();
        a.setNurseId(nurseId);
        a.setRoomId((long) roomId);
        a.setRoomNumber(roomNumber);
        a.setWardUnit(ward);
        a.setShiftLabel("Day Shift");
        a.setStartDate(LocalDate.now());
        a.setAssignmentDate(LocalDate.now());
        a.setStatus("Active");
        nurseRoomAssignmentRepository.save(a);
    }

    private void seedVitals(String pId, String hr, String bp, String spo2, String status, String notes) {
        NurseVitals v = new NurseVitals();
        v.setPatientId(pId);
        v.setHeartRate(hr);
        v.setBloodPressure(bp);
        v.setSpo2(spo2);
        v.setStatus(status);
        v.setNotes(notes);
        nurseVitalsRepository.save(v);
    }

    private void seedNotification(String nurseId, String type, String detail, boolean isCritical) {
        NurseNotification n = new NurseNotification();
        n.setNurseId(nurseId);
        n.setType(type);
        n.setDetail(detail);
        n.setIsCritical(isCritical);
        n.setIsRead(false);
        nurseNotificationRepository.save(n);
    }

    private void seedInventoryItem(String name, String cat, int stock, int reorder, String loc, String status) {
        NurseInventoryItem item = new NurseInventoryItem();
        item.setItemName(name);
        item.setCategory(cat);
        item.setCurrentStock(stock);
        item.setReorderLevel(reorder);
        item.setLocation(loc);
        item.setStatus(status);
        item.setLastUpdated(LocalDateTime.now());
        inventoryRepository.save(item);
    }

    private void seedSupplyRequest(String reqId, String reqBy, String itemName, String status) {
        NurseSupplyRequest req = new NurseSupplyRequest();
        req.setItemId(1L);
        req.setItemName(itemName);
        req.setRequestedQuantity(15);
        req.setReason("Restocking inventory");
        req.setPriority("ROUTINE");
        req.setRequesterNurseId("nurse");
        req.setRequesterName(reqBy);
        req.setRequesterRole("WARD_INCHARGE_NURSE");
        req.setWardCode("Cardiology");
        req.setRequestedAt(LocalDateTime.now());
        
        String upperStatus = status != null ? status.toUpperCase() : "PENDING";
        if ("ORDERED".equals(upperStatus)) {
            upperStatus = "PENDING";
        }
        req.setStatus(upperStatus);
        
        supplyRequestRepository.save(req);
    }
}
