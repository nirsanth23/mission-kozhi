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
            nurse.setPhone("+94 77 123 4567");
            nurse.setNic("199512345678");
            nurse.setDob("1995-10-15");
            nurse.setPhoneCode("+94");
            nurse.setProfilePic("https://images.unsplash.com/photo-1594824813573-246434e33963?w=200&h=200&fit=crop");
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
            seedRegistration("PX-99284-01", "Johnathan Doe", "Male", 45, "1981-04-12");
            seedRegistration("PX-99281", "Johnathan Smith", "Male", 48, "1978-08-22");
            seedRegistration("PX-99282", "Martha Higgins", "Female", 54, "1972-02-14");
            seedRegistration("PX-99283", "Anand Nair", "Male", 35, "1991-03-24");
            seedRegistration("PX-99285", "Sarah Williams", "Female", 28, "1998-05-18");
            seedRegistration("PX-99286", "Robert Chen", "Male", 65, "1961-10-10");
            seedRegistration("PX-99287", "Emily Davis", "Female", 12, "2014-06-12");
            seedRegistration("PX-99288", "Victor Hugo", "Male", 54, "1972-03-09");
            seedRegistration("PX-99289", "Elena Richardson", "Female", 42, "1984-07-21");
            seedRegistration("PX-99290", "Miller J.", "Male", 39, "1987-12-05");
            seedRegistration("PX-99291", "Rodriguez L.", "Female", 31, "1995-02-28");
            seedRegistration("PX-99292", "Zhang W.", "Male", 60, "1966-08-14");
            System.out.println("Patient Registrations seeded!");
        }

        // 4. Seed Beds
        if (bedRepository.count() == 0) {
            System.out.println("Seeding Beds...");
            // Cardiology Ward Beds
            seedBed(402, "Elena Richardson", "Occupied", "Cardiology", "General", "Inpatient");
            seedBed(405, "Sarah Williams", "Occupied", "Cardiology", "General", "Inpatient");
            seedBed(410, "Victor Hugo", "Occupied", "Cardiology", "General", "Inpatient");
            seedBed(415, "Marcus Thorne", "Occupied", "Cardiology", "General", "Inpatient");
            seedBed(418, null, "Available", "Cardiology", "General", "Inpatient");

            // ICU Ward Beds
            seedBed(1, "Anand Nair", "Occupied", "ICU", "ICU", "Inpatient");
            seedBed(2, "Robert Chen", "Occupied", "ICU", "ICU", "Occupied");
            seedBed(3, "Emily Davis", "Reserved", "ICU", "ICU", "Inpatient");
            seedBed(4, "Victor Hugo", "Maintenance", "ICU", "ICU", "Inpatient");

            // General Surgery Ward Beds
            seedBed(204, "Johnathan Smith", "Occupied", "General Surgery - Wing-A", "General", "Inpatient");

            // Ward 4C (301 - 324) - ICU North / Ward 4C Overview
            for (int roomNum = 301; roomNum <= 324; roomNum++) {
                String status = "Occupied";
                String patient = "Patient " + roomNum;
                if (roomNum == 304 || roomNum == 305 || roomNum == 323) {
                    status = "Urgent";
                    patient = "Urgent Patient " + roomNum;
                } else if (roomNum == 315 || roomNum == 318 || roomNum == 319 || roomNum == 320) {
                    status = "Available";
                    patient = null;
                }
                seedBed(roomNum, patient, status, "Ward 4C", "ICU", "Inpatient");
            }
            System.out.println("Beds seeded successfully!");
        }

        // 5. Seed Inpatients (Active Admitted Patients)
        if (inpatientRepository.count() == 0) {
            System.out.println("Seeding Inpatients...");
            seedInpatient("PX-99284-01", "Johnathan Doe", "Cardiology", "402", "Hypertension", "11/20/2024, 10:00 AM");
            seedInpatient("PX-99281", "Johnathan Smith", "General Surgery - Wing-A", "204", "Post-Op Recovery", "11/18/2024, 09:00 AM");
            seedInpatient("PX-99283", "Anand Nair", "ICU", "402", "Post-Op Recovery", "11/19/2024, 02:00 PM");
            seedInpatient("PX-99285", "Sarah Williams", "ICU", "405", "Observation", "11/17/2024, 11:30 AM");
            seedInpatient("PX-99286", "Robert Chen", "ICU", "405", "General Care", "11/16/2024, 08:00 AM");
            seedInpatient("PX-99287", "Emily Davis", "ICU", "409", "Pre-Op Observation", "11/19/2024, 04:00 PM");
            seedInpatient("PX-99288", "Victor Hugo", "ICU", "410", "Critical Observation", "11/15/2024, 10:30 AM");
            seedInpatient("PX-99289", "Elena Richardson", "Cardiology", "402", "Tachycardia", "11/20/2024, 02:15 PM");
            System.out.println("Inpatients seeded successfully!");
        }

        // 6. Seed Nurse Assignments for "nurse"
        if (nurseRoomAssignmentRepository.count() == 0) {
            System.out.println("Seeding Nurse Room Assignments...");
            seedAssignment("nurse", 402, "402", "Cardiology");
            seedAssignment("nurse", 405, "405", "Cardiology");
            seedAssignment("nurse", 410, "410", "Cardiology");
            seedAssignment("nurse", 415, "415", "Cardiology");
            seedAssignment("nurse", 418, "418", "Cardiology");
            seedAssignment("nurse", 204, "204", "General Surgery - Wing-A");
            
            // Assign Ward 4C rooms for Ward Overview
            for (int r = 301; r <= 324; r++) {
                seedAssignment("nurse", r, String.valueOf(r), "Ward 4C");
            }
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
        Doctor d = new Doctor();
        d.setDoctorId(doctorId);
        d.setName(name);
        d.setSpecialization(spec);
        d.setStatus("Available");
        d.setPhone("+94 77 123 4567");
        d.setEmail(name.toLowerCase().replace(" ", "") + "@hospital.com");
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
        req.setRequestId(reqId);
        req.setRequestedBy(reqBy);
        req.setItemName(itemName);
        req.setStatus(status);
        supplyRequestRepository.save(req);
    }
}
