package com.hms.Backend.receptionist.controller;

import com.hms.Backend.receptionist.model.VisitorInquiry;
import com.hms.Backend.receptionist.service.VisitorInquiryService;
import com.hms.Backend.admin.model.Bed;
import com.hms.Backend.admin.repository.BedRepository;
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
    private BedRepository bedRepository;

    @Autowired
    private PatientRegistrationRepository patientRegistrationRepository;

    // Get currently active inpatients from beds table filtered by Emergency & Critical Care and Clinical Department
    @GetMapping("/current-inpatients")
    public ResponseEntity<List<Map<String, Object>>> getCurrentInpatients() {
        List<Bed> allBeds = bedRepository.findAll();
        List<Map<String, Object>> result = new ArrayList<>();

        // Target department categories
        Set<String> allowedCategories = new HashSet<>(Arrays.asList(
            "Emergency & Critical Care",
            "Clinical Department"
        ));

        for (Bed bed : allBeds) {
            // Filter: only beds with a patient AND in the allowed department categories
            if (bed.getPatientId() == null || bed.getPatientId().trim().isEmpty()) continue;
            if (bed.getDepartmentCategory() == null) continue;

            String cat = bed.getDepartmentCategory().trim();
            boolean isAllowed = allowedCategories.stream()
                .anyMatch(allowed -> allowed.equalsIgnoreCase(cat));
            if (!isAllowed) continue;

            String pId = bed.getPatientId().trim();
            Map<String, Object> map = new LinkedHashMap<>();
            map.put("id", bed.getId());
            map.put("patientId", pId);
            map.put("name", bed.getPatientName() != null ? bed.getPatientName() : "");
            map.put("patientName", bed.getPatientName() != null ? bed.getPatientName() : "");
            map.put("ward", bed.getWardUnit() != null ? bed.getWardUnit() : "");
            map.put("bed", String.valueOf(bed.getBedNumber()));
            map.put("wardNo", (bed.getWardUnit() != null ? bed.getWardUnit() : ""));
            map.put("bedNo", String.valueOf(bed.getBedNumber()));
            map.put("doctorName", bed.getDoctorName() != null ? bed.getDoctorName() : "");
            map.put("doctorId", bed.getDoctorId() != null ? bed.getDoctorId() : "");
            map.put("departmentCategory", cat);
            map.put("roomType", bed.getRoomType() != null ? bed.getRoomType() : "");
            map.put("roomCategory", bed.getRoomCategory() != null ? bed.getRoomCategory() : "");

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
