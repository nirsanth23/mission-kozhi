package com.hms.Backend.nurse.controller;

import com.hms.Backend.admin.model.Bed;
import com.hms.Backend.admin.model.Nurse;
import com.hms.Backend.admin.repository.BedRepository;
import com.hms.Backend.admin.repository.NurseRepository;
import com.hms.Backend.nurse.dto.NursePatientResponseDto;
import com.hms.Backend.nurse.model.*;
import com.hms.Backend.nurse.repository.*;
import com.hms.Backend.nurse.service.NurseDashboardService;
import com.hms.Backend.nurse.service.NursePatientService;
import com.hms.Backend.pharmacist.model.Medicine;
import com.hms.Backend.pharmacist.repository.MedicineRepository;
import com.hms.Backend.receptionist.model.Inpatient;
import com.hms.Backend.receptionist.repository.InpatientRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/nurse")
public class NursePatientController {

    @Autowired
    private NursePatientService nursePatientService;

    @Autowired
    private NurseDashboardService nurseDashboardService;

    @Autowired
    private BedRepository bedRepository;

    @Autowired
    private NurseVitalsRepository nurseVitalsRepository;

    @Autowired
    private NurseDailyNoteRepository nurseDailyNoteRepository;

    @Autowired
    private NurseNotificationRepository nurseNotificationRepository;

    @Autowired
    private NurseTransferRepository nurseTransferRepository;

    @Autowired
    private NurseAdmissionRequestRepository nurseAdmissionRequestRepository;

    @Autowired
    private NurseRepository nurseRepository;

    @Autowired
    private InpatientRepository inpatientRepository;

    @Autowired
    private MedicineRepository medicineRepository;

    // ═══════════════════════════════════════════
    //  PATIENTS
    // ═══════════════════════════════════════════
    @GetMapping("/patients")
    public ResponseEntity<List<NursePatientResponseDto>> getAllPatients() {
        return ResponseEntity.ok(nursePatientService.getAllAdmittedPatients());
    }

    // ═══════════════════════════════════════════
    //  VITALS
    // ═══════════════════════════════════════════
    @PostMapping("/vitals")
    public ResponseEntity<NurseVitals> addVitals(@RequestBody NurseVitals vitals) {
        return ResponseEntity.ok(nursePatientService.saveVitals(vitals));
    }

    @GetMapping("/vitals/history/{patientId}")
    public ResponseEntity<List<NurseVitals>> getVitalsHistory(@PathVariable String patientId) {
        return ResponseEntity.ok(nurseVitalsRepository.findByPatientIdOrderByRecordedAtDesc(patientId));
    }

    // ═══════════════════════════════════════════
    //  DASHBOARD STATS
    // ═══════════════════════════════════════════
    @GetMapping("/dashboard/stats")
    public ResponseEntity<Map<String, Object>> getDashboardStats() {
        return ResponseEntity.ok(nurseDashboardService.getDashboardStats());
    }

    // ═══════════════════════════════════════════
    //  BEDS (from Admin Beds table)
    // ═══════════════════════════════════════════
    @GetMapping("/beds")
    public ResponseEntity<List<Bed>> getAllBeds() {
        return ResponseEntity.ok(bedRepository.findAll());
    }

    @PutMapping("/beds/{id}/status")
    public ResponseEntity<Bed> updateBedStatus(@PathVariable Long id, @RequestBody Map<String, String> body) {
        return bedRepository.findById(id)
                .map(bed -> {
                    bed.setStatus(body.get("status"));
                    if (body.containsKey("patientName")) {
                        bed.setPatientName(body.get("patientName"));
                    }
                    return ResponseEntity.ok(bedRepository.save(bed));
                })
                .orElse(ResponseEntity.notFound().build());
    }

    // ═══════════════════════════════════════════
    //  DAILY NOTES
    // ═══════════════════════════════════════════
    @GetMapping("/daily-notes")
    public ResponseEntity<List<NurseDailyNote>> getAllDailyNotes() {
        return ResponseEntity.ok(nurseDailyNoteRepository.findAllByOrderByCreatedAtDesc());
    }

    @PostMapping("/daily-notes")
    public ResponseEntity<NurseDailyNote> saveDailyNote(@RequestBody NurseDailyNote note) {
        return ResponseEntity.status(HttpStatus.CREATED).body(nurseDailyNoteRepository.save(note));
    }

    // ═══════════════════════════════════════════
    //  NOTIFICATIONS
    // ═══════════════════════════════════════════
    @GetMapping("/notifications")
    public ResponseEntity<List<NurseNotification>> getAllNotifications() {
        return ResponseEntity.ok(nurseNotificationRepository.findAllByOrderByCreatedAtDesc());
    }

    @PutMapping("/notifications/{id}/read")
    public ResponseEntity<NurseNotification> toggleReadStatus(@PathVariable Long id) {
        return nurseNotificationRepository.findById(id)
                .map(notification -> {
                    notification.setIsRead(!notification.getIsRead());
                    return ResponseEntity.ok(nurseNotificationRepository.save(notification));
                })
                .orElse(ResponseEntity.notFound().build());
    }

    // ═══════════════════════════════════════════
    //  PATIENT TRANSFER
    // ═══════════════════════════════════════════
    @GetMapping("/transfers")
    public ResponseEntity<List<NurseTransfer>> getAllTransfers() {
        return ResponseEntity.ok(nurseTransferRepository.findAllByOrderByCreatedAtDesc());
    }

    @PostMapping("/transfers")
    public ResponseEntity<NurseTransfer> createTransfer(@RequestBody NurseTransfer transfer) {
        // Save the transfer record
        NurseTransfer saved = nurseTransferRepository.save(transfer);

        // Update the inpatient record's ward and bed
        List<Inpatient> inpatients = inpatientRepository.findAll();
        for (Inpatient ip : inpatients) {
            if (ip.getPatientId() != null && ip.getPatientId().equals(transfer.getPatientId())) {
                ip.setWard(transfer.getToWard());
                ip.setRoom(transfer.getToBed());
                inpatientRepository.save(ip);
                break;
            }
        }

        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    // ═══════════════════════════════════════════
    //  ADMISSION REQUESTS (Receptionist approval)
    // ═══════════════════════════════════════════
    @GetMapping("/admissions")
    public ResponseEntity<List<NurseAdmissionRequest>> getAllAdmissionRequests() {
        return ResponseEntity.ok(nurseAdmissionRequestRepository.findAllByOrderByCreatedAtDesc());
    }

    @PostMapping("/admissions")
    public ResponseEntity<NurseAdmissionRequest> createAdmissionRequest(@RequestBody NurseAdmissionRequest request) {
        request.setStatus("PENDING");
        return ResponseEntity.status(HttpStatus.CREATED).body(nurseAdmissionRequestRepository.save(request));
    }

    // Receptionist uses this endpoint to approve/reject
    @PutMapping("/admissions/{id}/review")
    public ResponseEntity<NurseAdmissionRequest> reviewAdmission(
            @PathVariable Long id, @RequestBody Map<String, String> body) {
        return nurseAdmissionRequestRepository.findById(id)
                .map(req -> {
                    String newStatus = body.get("status"); // APPROVED or REJECTED
                    req.setStatus(newStatus);
                    req.setReviewedBy(body.getOrDefault("reviewedBy", "Receptionist"));

                    // If approved, create the actual Inpatient record
                    if ("APPROVED".equals(newStatus)) {
                        Inpatient inpatient = new Inpatient();
                        inpatient.setPatientId(req.getPatientId());
                        inpatient.setPatientName(req.getPatientName());
                        inpatient.setDiagnosis(req.getAdmissionReason());
                        inpatient.setWard(req.getWard());
                        inpatient.setRoom(req.getBed());
                        inpatient.setAdmissionDate(java.time.LocalDate.now().toString());
                        inpatientRepository.save(inpatient);
                    }

                    return ResponseEntity.ok(nurseAdmissionRequestRepository.save(req));
                })
                .orElse(ResponseEntity.notFound().build());
    }

    // ═══════════════════════════════════════════
    //  INVENTORY (Pharmacist read-only)
    // ═══════════════════════════════════════════
    @GetMapping("/inventory/medicines")
    public ResponseEntity<List<Medicine>> getMedicines() {
        return ResponseEntity.ok(medicineRepository.findAll());
    }

    // ═══════════════════════════════════════════
    //  PROFILE UPDATE
    // ═══════════════════════════════════════════
    @PutMapping("/profile")
    public ResponseEntity<?> updateProfile(@RequestBody Map<String, String> body) {
        String nurseId = body.get("nurseId");
        if (nurseId == null || nurseId.isEmpty()) {
            return ResponseEntity.badRequest().body("nurseId is required");
        }

        Optional<Nurse> nurseOpt = nurseRepository.findByNurseId(nurseId);
        if (nurseOpt.isEmpty()) {
            return ResponseEntity.notFound().build();
        }

        Nurse nurse = nurseOpt.get();
        if (body.containsKey("name")) nurse.setName(body.get("name"));
        if (body.containsKey("phone")) nurse.setPhone(body.get("phone"));
        if (body.containsKey("email")) nurse.setEmail(body.get("email"));
        if (body.containsKey("wardNumber")) nurse.setWardNumber(body.get("wardNumber"));

        return ResponseEntity.ok(nurseRepository.save(nurse));
    }
}
