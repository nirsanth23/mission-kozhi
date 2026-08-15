package com.hms.Backend.receptionist.controller;

import com.hms.Backend.receptionist.model.VisitorInquiry;
import com.hms.Backend.receptionist.service.VisitorInquiryService;
import com.hms.Backend.doctor.model.DoctorInpatient;
import com.hms.Backend.doctor.model.InpatientHistory;
import com.hms.Backend.doctor.repository.DoctorInpatientRepository;
import com.hms.Backend.doctor.repository.InpatientHistoryRepository;
import com.hms.Backend.receptionist.model.PatientRegistration;
import com.hms.Backend.receptionist.repository.PatientRegistrationRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
@RequestMapping("/api/visitor-inquiries")
public class VisitorInquiryController {

    @Autowired
    private VisitorInquiryService service;

    @Autowired
    private DoctorInpatientRepository doctorInpatientRepository;

    @Autowired
    private InpatientHistoryRepository inpatientHistoryRepository;

    @Autowired
    private PatientRegistrationRepository patientRegistrationRepository;

    // Get currently active inpatients (cross-referenced with inpatient_history to exclude discharged patients)
    @GetMapping("/current-inpatients")
    public ResponseEntity<List<Map<String, Object>>> getCurrentInpatients() {
        List<DoctorInpatient> activeInpatients = doctorInpatientRepository.findActive();
        List<Map<String, Object>> result = new ArrayList<>();

        for (DoctorInpatient ip : activeInpatients) {
            String pId = ip.getPatientId();
            if (pId == null || pId.trim().isEmpty()) continue;

            // Check inpatient_history table to ensure the latest action is NOT DISCHARGED
            List<InpatientHistory> history = inpatientHistoryRepository.findByPatientIdOrderByActionDateDesc(pId);
            if (!history.isEmpty()) {
                InpatientHistory latestHistory = history.get(0);
                if ("DISCHARGED".equalsIgnoreCase(latestHistory.getActionType())) {
                    continue; // Exclude discharged patient
                }
            }

            Map<String, Object> map = new LinkedHashMap<>();
            map.put("id", ip.getId());
            map.put("patientId", ip.getPatientId());
            map.put("name", ip.getPatientName());
            map.put("patientName", ip.getPatientName());
            map.put("ward", ip.getWard());
            map.put("bed", ip.getBed() != null ? ip.getBed() : "");
            String wardBedDisplay = (ip.getWard() != null ? ip.getWard() : "") + (ip.getBed() != null && !ip.getBed().trim().isEmpty() ? " / " + ip.getBed() : "");
            map.put("wardNo", wardBedDisplay);
            map.put("doctorName", ip.getDoctorName());
            map.put("doctorId", ip.getDoctorId());
            map.put("diagnosis", ip.getDiagnosis());
            map.put("admissionDate", ip.getAdmissionDate());

            // Enrich with registered patient details (NIC, Age, Gender, Phone)
            Optional<PatientRegistration> regOpt = patientRegistrationRepository.findByPatientId(pId);
            if (regOpt.isPresent()) {
                PatientRegistration reg = regOpt.get();
                map.put("nic", reg.getNic());
                map.put("gender", reg.getGender());
                map.put("age", reg.getAge());
                map.put("phone", reg.getMobileNumber());
            }

            result.add(map);
        }

        return ResponseEntity.ok(result);
    }

    // Retrieve all visitor inquiries
    @GetMapping
    public List<VisitorInquiry> getAllInquiries() {
        return service.getAllInquiries();
    }

    @GetMapping("/next-pass-number")
    public ResponseEntity<Map<String, String>> getNextPassNumber() {
        long nextSeq = service.getNextPassSequence();
        return ResponseEntity.ok(Map.of("nextPassNumber", "VP-" + nextSeq));
    }

    // Get a single inquiry by ID
    @GetMapping("/{id}")
    public ResponseEntity<VisitorInquiry> getInquiryById(@PathVariable Long id) {
        return service.getInquiryById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    // Create a new visitor inquiry
    @PostMapping
    public ResponseEntity<VisitorInquiry> createInquiry(@RequestBody VisitorInquiry inquiry) {
        VisitorInquiry saved = service.saveInquiry(inquiry);
        return ResponseEntity.ok(saved);
    }

    // Update a visitor inquiry
    @PutMapping("/{id}")
    public ResponseEntity<VisitorInquiry> updateInquiry(@PathVariable Long id, @RequestBody VisitorInquiry details) {
        try {
            return ResponseEntity.ok(service.updateInquiry(id, details));
        } catch (RuntimeException e) {
            return ResponseEntity.notFound().build();
        }
    }

    // Patch status only
    @PatchMapping("/{id}/status")
    public ResponseEntity<VisitorInquiry> updateStatus(@PathVariable Long id, @RequestBody Map<String, String> body) {
        try {
            String status = body.get("status");
            return ResponseEntity.ok(service.updateStatus(id, status));
        } catch (RuntimeException e) {
            return ResponseEntity.notFound().build();
        }
    }

    // Get count of all inquiries (for dashboard card)
    @GetMapping("/count")
    public ResponseEntity<Long> getCount() {
        return ResponseEntity.ok(service.countAllInquiries());
    }

    // Delete an inquiry
    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteInquiry(@PathVariable Long id) {
        service.deleteInquiry(id);
        return ResponseEntity.ok().build();
    }
}
