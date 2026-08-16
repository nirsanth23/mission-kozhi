package com.hms.Backend.doctor.controller;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Objects;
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
import com.hms.Backend.receptionist.model.PatientAppointment;
import com.hms.Backend.receptionist.repository.InpatientRepository;
import com.hms.Backend.receptionist.repository.PatientRegistrationRepository;
import com.hms.Backend.receptionist.repository.PatientAppointmentRepository;
import com.hms.Backend.admin.repository.DoctorRepository;
import com.hms.Backend.admin.model.Doctor;
import com.hms.Backend.doctor.repository.DoctorReferralRepository;
import com.hms.Backend.doctor.model.DoctorReferral;
import com.hms.Backend.doctor.repository.DoctorInpatientRepository;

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

    @GetMapping
    public ResponseEntity<List<Map<String, Object>>> getAllPatients(
            @RequestParam(name = "filter", required = false) String filter) {
        
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        String currentDoctorCode = ""; // no default — must resolve from auth
        if (authentication != null && authentication.isAuthenticated()
                && authentication.getName() != null
                && !"anonymousUser".equalsIgnoreCase(authentication.getName())) {
            currentDoctorCode = authentication.getName().trim();
        }

        String doctorName = "";
        Optional<Doctor> docOpt = doctorRepository.findByDoctorId(currentDoctorCode);
        if (docOpt.isPresent()) {
            doctorName = docOpt.get().getName();
        }

        List<PatientAppointment> appointments = java.util.Collections.emptyList();
        if (doctorName != null && !doctorName.isEmpty()) {
            appointments = patientAppointmentRepository
                    .findByDoctorNameOrderByAppointmentDateAscAppointmentTimeAsc(doctorName);
        }

        List<String> patientIds = appointments.stream()
                .map(PatientAppointment::getPatientId)
                .filter(Objects::nonNull)
                .collect(Collectors.toList());

        List<DoctorReferral> incomingReferrals = doctorReferralRepository.findByReferredToDoctorCodeOrderByCreatedAtDesc(currentDoctorCode);
        
        List<String> referredPatientIds = incomingReferrals.stream()
                .map(DoctorReferral::getPatientCode)
                .filter(Objects::nonNull)
                .collect(Collectors.toList());

        patientIds.addAll(referredPatientIds);
        patientIds = patientIds.stream().distinct().collect(Collectors.toList());

        List<PatientRegistration> patients = java.util.Collections.emptyList();
        if (!patientIds.isEmpty()) {
            patients = patientRegistrationRepository.findByPatientIdIn(patientIds).stream()
                    .sorted((p1, p2) -> {
                        String id1 = p1.getPatientId() != null ? p1.getPatientId() : "";
                        String id2 = p2.getPatientId() != null ? p2.getPatientId() : "";
                        return id2.compareTo(id1);
                    })
                    .collect(Collectors.toList());
        }
        
        List<Map<String, Object>> response = patients.stream()
                .map(this::convertToMap)
                .collect(Collectors.toList());
        
        return ResponseEntity.ok(response);
    }

    @GetMapping("/{patientId}")
    // Pulls up the specific details for the requested patient by patient id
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
    // Retrieves a complete list of emergency inpatients from the system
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
            // map ward name -> category for quick lookup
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
            // fallback to previous behavior (ward named ICU)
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
