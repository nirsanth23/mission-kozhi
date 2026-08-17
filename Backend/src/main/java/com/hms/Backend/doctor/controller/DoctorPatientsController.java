package com.hms.Backend.doctor.controller;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.hms.Backend.doctor.service.ObservationService;
import com.hms.Backend.receptionist.model.PatientRegistration;
import com.hms.Backend.receptionist.model.Inpatient;
import com.hms.Backend.receptionist.model.OpdAppointment;
import com.hms.Backend.receptionist.model.PatientAppointment;
import com.hms.Backend.receptionist.repository.InpatientRepository;
import com.hms.Backend.receptionist.repository.PatientRegistrationRepository;
import com.hms.Backend.receptionist.repository.PatientAppointmentRepository;
import com.hms.Backend.receptionist.repository.OpdAppointmentRepository;
import com.hms.Backend.admin.repository.DoctorRepository;
import com.hms.Backend.admin.repository.SurgeryRepository;
import com.hms.Backend.admin.model.Doctor;
import com.hms.Backend.admin.model.Surgery;
import com.hms.Backend.admin.service.DoctorDutyTrackerService;
import com.hms.Backend.doctor.repository.DoctorReferralRepository;
import com.hms.Backend.doctor.model.DoctorReferral;
import com.hms.Backend.doctor.repository.DoctorInpatientRepository;
import com.hms.Backend.doctor.model.DoctorInpatient;

@RestController
@RequestMapping("/api/doctor/patients")
public class DoctorPatientsController {

    @Autowired
    private PatientRegistrationRepository patientRegistrationRepository;

    @Autowired
    private InpatientRepository inpatientRepository;

    @Autowired
    private com.hms.Backend.admin.repository.WardRepository wardRepository;

    @Autowired
    private ObservationService observationService;

    @Autowired
    private PatientAppointmentRepository patientAppointmentRepository;

    @Autowired
    private DoctorRepository doctorRepository;

    @Autowired
    private DoctorReferralRepository doctorReferralRepository;

    @Autowired
    private DoctorInpatientRepository doctorInpatientRepository;

    @Autowired
    private DoctorDutyTrackerService dutyTrackerService;

    @Autowired
    private SurgeryRepository surgeryRepository;

    @Autowired
    private OpdAppointmentRepository opdAppointmentRepository;

    @GetMapping
    public ResponseEntity<List<Map<String, Object>>> getAllPatients(
            @RequestParam(name = "filter", required = false) String filter) {
        
        // 1. Resolve current doctor from JWT authentication
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        String currentDoctorCode = "";
        if (authentication != null && authentication.isAuthenticated()
                && authentication.getName() != null
                && !"anonymousUser".equalsIgnoreCase(authentication.getName())) {
            currentDoctorCode = authentication.getName().trim();
        }

        // 2. Fetch doctor profile (name + specialization)
        Optional<Doctor> docOpt = doctorRepository.findByDoctorId(currentDoctorCode);
        if (docOpt.isEmpty()) {
            return ResponseEntity.ok(Collections.emptyList());
        }
        Doctor doctor = docOpt.get();
        String doctorName = doctor.getName();
        String specialization = doctor.getSpecialization() != null ? doctor.getSpecialization().trim() : "";

        // 3. Get current duty info (type + unit name) for the day, respecting the exact current time
        DoctorDutyTrackerService.DutyInfo dutyInfo = dutyTrackerService.getCurrentDutyInfo(currentDoctorCode);

        // 4. Collect patient IDs based on role + duty
        Set<String> patientIds = new LinkedHashSet<>();
        String todayStr = LocalDate.now().format(DateTimeFormatter.ofPattern("yyyy-MM-dd"));

        if ("General Medicine".equalsIgnoreCase(specialization)) {
            // ── GENERAL MEDICINE DOCTOR ──
            // Patients come from the unit they are assigned to
            collectGeneralMedicinePatients(dutyInfo, todayStr, patientIds);

        } else if ("General Surgeon".equalsIgnoreCase(specialization)) {
            // ── GENERAL SURGEON ──
            // Patients come from surgeries scheduled in their assigned OT room today
            collectGeneralSurgeonPatients(dutyInfo, todayStr, patientIds);

        } else {
            // ── SPECIALIST (all other specializations) ──
            collectSpecialistPatients(currentDoctorCode, doctorName, todayStr, patientIds);
        }

        // Add any patients referred to this doctor (applies to all specializations)
        List<DoctorReferral> referrals = doctorReferralRepository
                .findByReferredToDoctorCodeOrderByCreatedAtDesc(currentDoctorCode);
        referrals.forEach(r -> {
            if (r.getPatientCode() != null) {
                // If they specifically meant today, we can filter by today, but generally active referrals are fine.
                // Assuming all referrals for this doctor should appear in My Patients.
                patientIds.add(r.getPatientCode());
            }
        });

        // 5. Resolve full patient details from patient_registrations
        List<Map<String, Object>> response;
        if (!patientIds.isEmpty()) {
            List<PatientRegistration> patients = patientRegistrationRepository
                    .findByPatientIdIn(new ArrayList<>(patientIds));
            response = patients.stream()
                    .map(this::convertToMap)
                    .collect(Collectors.toList());
        } else {
            response = Collections.emptyList();
        }

        return ResponseEntity.ok(response);
    }

    /**
     * General Medicine: Patients from the assigned Ward, ICU, or OPD unit.
     */
    private void collectGeneralMedicinePatients(DoctorDutyTrackerService.DutyInfo dutyInfo, String todayStr, Set<String> patientIds) {
        if (dutyInfo == null || "Unassigned".equals(dutyInfo.dutyType) || dutyInfo.unitName == null) {
            return; // No assignment → empty patient list
        }

        String unitName = dutyInfo.unitName;

        switch (dutyInfo.dutyType) {
            case "Ward":
            case "ICU":
                // Fetch active inpatients from receptionist_inpatient_admission where ward matches the unit
                List<Inpatient> wardInpatients = inpatientRepository
                        .findByWardIgnoreCaseAndStatusIgnoreCaseOrderByCreatedAtDesc(unitName, "ADMITTED");
                wardInpatients.forEach(ip -> {
                    if (ip.getPatientId() != null) patientIds.add(ip.getPatientId());
                });
                
                // Also fetch from the doctor's inpatients table (patients admitted by doctors)
                List<DoctorInpatient> docInpatients = doctorInpatientRepository.findActiveByWard(unitName);
                if (docInpatients != null) {
                    docInpatients.forEach(ip -> {
                        if (ip.getPatientId() != null) patientIds.add(ip.getPatientId());
                    });
                }
                break;

            case "OPD":
                // Fetch OPD appointments where room_no matches and date is today
                List<OpdAppointment> opdAppts = opdAppointmentRepository
                        .findByRoomNoIgnoreCaseAndDate(unitName, todayStr);
                opdAppts.forEach(appt -> {
                    if (appt.getPatientId() != null) patientIds.add(appt.getPatientId());
                });
                break;

            default:
                // For Consultation or OT assignment on a General Medicine doctor, no patients
                break;
        }
    }

    /**
     * General Surgeon: Patients from surgeries scheduled in their assigned OT room today.
     */
    private void collectGeneralSurgeonPatients(DoctorDutyTrackerService.DutyInfo dutyInfo, String todayStr, Set<String> patientIds) {
        if (dutyInfo == null || "Unassigned".equals(dutyInfo.dutyType) || dutyInfo.unitName == null) {
            return;
        }

        if ("OT".equals(dutyInfo.dutyType)) {
            List<Surgery> surgeries = surgeryRepository.findBySurgeryDate(LocalDate.now());
            surgeries.forEach(s -> {
                if (s.getOtRoom() != null && s.getOtRoom().toLowerCase().contains(dutyInfo.unitName.toLowerCase())) {
                    if (s.getPatientId() != null) {
                        patientIds.add(s.getPatientId());
                    }
                }
            });
        }
    }

    /**
     * Specialist: Appointments today + Inpatients admitted by them + Surgeries by them + Referrals to them.
     */
    private void collectSpecialistPatients(String doctorCode, String doctorName, String todayStr, Set<String> patientIds) {
        // 1. Today's appointments (from appointments table, matched by doctor name + today's date)
        if (doctorName != null && !doctorName.isEmpty()) {
            List<PatientAppointment> todayAppts = patientAppointmentRepository
                    .findByDoctorNameAndAppointmentDate(doctorName, todayStr);
            todayAppts.forEach(a -> {
                if (a.getPatientId() != null) patientIds.add(a.getPatientId());
            });
        }

        // 2. Inpatients admitted by this doctor (from inpatients table, matched by doctor_id, active only)
        List<DoctorInpatient> myInpatients = doctorInpatientRepository.findByDoctorId(doctorCode);
        myInpatients.stream()
                .filter(ip -> {
                    String status = ip.getStatus() != null ? ip.getStatus().toLowerCase() : "";
                    return !status.equals("discharged") && !status.equals("cancelled") 
                           && !status.equals("completed") && !status.equals("transferred_out");
                })
                .forEach(ip -> {
                    if (ip.getPatientId() != null) patientIds.add(ip.getPatientId());
                });

        // 3. Surgeries scheduled by this doctor (from surgeries table, matched by doctor_id)
        List<Surgery> mySurgeries = surgeryRepository.findByDoctorIdOrderBySurgeryDateDesc(doctorCode);
        mySurgeries.stream()
                .filter(s -> !"Cancelled".equalsIgnoreCase(s.getStatus()) && !"Completed".equalsIgnoreCase(s.getStatus()))
                .forEach(s -> {
                    if (s.getPatientId() != null) patientIds.add(s.getPatientId());
                });
    }

    @GetMapping("/{patientId}")
    public ResponseEntity<Map<String, Object>> getPatientByPatientId(@PathVariable String patientId) {
        Optional<PatientRegistration> patient = patientRegistrationRepository.findByPatientId(patientId);
        if (patient.isPresent()) {
            return ResponseEntity.ok(convertToMap(patient.get()));
        }
        return ResponseEntity.notFound().build();
    }

    private Map<String, Object> convertToMap(PatientRegistration patient) {
        Map<String, Object> map = new HashMap<>();
        map.put("id", patient.getPatientId());
        map.put("patientCode", patient.getPatientId());
        map.put("name", patient.getName());
        map.put("nic", patient.getNic());
        map.put("mobileNumber", patient.getMobileNumber());
        map.put("email", patient.getEmail());
        map.put("gender", patient.getGender());
        map.put("age", patient.getAge());
        map.put("address", patient.getAddress());
        map.put("emergencyContact", patient.getEmergencyContact());
        
        // Check if patient is an inpatient in the doctor's inpatients table
        boolean isInpatient = doctorInpatientRepository.findFirstByPatientIdAndStatusOrderByIdDesc(patient.getPatientId(), "In Ward").isPresent();
        map.put("isInpatient", isInpatient);
        
        // Get latest observations for this patient
        var observations = observationService.getObservationsByPatientCode(patient.getPatientId());
        map.put("observations", observations);

        // Registered / created date from patient registration
        map.put("registeredDate", patient.getCreatedAt());
        
        return map;
    }

    @GetMapping("/emergency")
    public ResponseEntity<List<Map<String, Object>>> getEmergencyInpatients() {
        // Find wards whose category indicates Intensive Care / ICU
        List<com.hms.Backend.admin.model.Ward> icuWards = wardRepository.findByCategoryContainingIgnoreCase("intensive");
        if (icuWards == null || icuWards.isEmpty()) {
            icuWards = wardRepository.findByCategoryContainingIgnoreCase("icu");
        }

        List<Map<String, Object>> response;

        List<Inpatient> inpatients;
        if (icuWards != null && !icuWards.isEmpty()) {
            java.util.List<String> wardNames = icuWards.stream().map(w -> w.getName()).collect(Collectors.toList());
            inpatients = inpatientRepository.findByWardInAndDischargeDateIsNullOrderByCreatedAtDesc(wardNames);
            java.util.Map<String, String> wardCategoryMap = icuWards.stream()
                .filter(w -> w.getName() != null)
                .collect(Collectors.toMap(w -> w.getName().toLowerCase(), w -> w.getCategory(), (a, b) -> a));

            response = inpatients.stream().map(ip -> {
                Map<String, Object> map = new HashMap<>();
                map.put("id", ip.getPatientId());
                map.put("patientCode", ip.getPatientId());
                map.put("name", ip.getPatientName());
                map.put("ward", ip.getWard());
                map.put("bedNumber", ip.getRoom());
                map.put("department", ip.getDiagnosis());
                map.put("admittedOn", ip.getAdmissionDate());
                map.put("isInpatient", true);

                String category = null;
                if (ip.getWard() != null) {
                    category = wardCategoryMap.get(ip.getWard().toLowerCase());
                }
                if (category != null) map.put("wardCategory", category);
                Optional<PatientRegistration> reg = patientRegistrationRepository.findByPatientId(ip.getPatientId());
                reg.ifPresent(p -> {
                    map.put("age", p.getAge());
                    map.put("mobileNumber", p.getMobileNumber());
                    map.put("registeredDate", p.getCreatedAt());
                });

                return map;
            }).collect(Collectors.toList());

        } else {
            inpatients = inpatientRepository.findByWardIgnoreCaseAndDischargeDateIsNullOrderByCreatedAtDesc("ICU");

            response = inpatients.stream().map(ip -> {
                Map<String, Object> map = new HashMap<>();
                map.put("id", ip.getPatientId());
                map.put("patientCode", ip.getPatientId());
                map.put("name", ip.getPatientName());
                map.put("ward", ip.getWard());
                map.put("bedNumber", ip.getRoom());
                map.put("department", ip.getDiagnosis());
                map.put("admittedOn", ip.getAdmissionDate());
                map.put("isInpatient", true);

                Optional<PatientRegistration> reg = patientRegistrationRepository.findByPatientId(ip.getPatientId());
                reg.ifPresent(p -> {
                    map.put("age", p.getAge());
                    map.put("mobileNumber", p.getMobileNumber());
                    map.put("registeredDate", p.getCreatedAt());
                });

                return map;
            }).collect(Collectors.toList());
        }

        return ResponseEntity.ok(response);
    }
}
