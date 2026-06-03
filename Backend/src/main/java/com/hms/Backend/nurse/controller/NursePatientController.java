package com.hms.Backend.nurse.controller;

import com.hms.Backend.admin.model.Bed;
import com.hms.Backend.admin.model.Nurse;
import com.hms.Backend.admin.repository.BedRepository;
import com.hms.Backend.admin.repository.NurseRepository;
import com.hms.Backend.nurse.model.*;
import com.hms.Backend.nurse.repository.*;
import com.hms.Backend.nurse.service.NurseDashboardService;
import com.hms.Backend.nurse.service.NursePatientService;
import com.hms.Backend.nurse.service.NurseExtraServiceService;
import com.hms.Backend.nurse.service.NurseInpatientVisitService;
import com.hms.Backend.nurse.service.NurseInpatientBillingService;
import com.hms.Backend.admin.model.AdminServiceNursePricing;
import com.hms.Backend.admin.repository.AdminServiceNursePricingRepository;
import com.hms.Backend.pharmacist.repository.MedicineRepository;
import com.hms.Backend.receptionist.repository.InpatientRepository;
import com.hms.Backend.receptionist.model.Inpatient;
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
    private NurseRepository nurseRepository;

    @Autowired
    private InpatientRepository inpatientRepository;

    @Autowired
    private MedicineRepository medicineRepository;

    @Autowired
    private NurseExtraServiceService nurseExtraServiceService;

    @Autowired
    private NurseInpatientVisitService nurseInpatientVisitService;

    @Autowired
    private NurseInpatientBillingService nurseInpatientBillingService;

    @Autowired
    private AdminServiceNursePricingRepository adminServiceNursePricingRepository;

    @Autowired
    private OTBookingRepository otBookingRepository;

    @Autowired
    private DischargeChecklistRepository dischargeChecklistRepository;

    @Autowired
    private NurseInventoryRepository nurseInventoryRepository;

    @Autowired
    private NurseSupplyRequestRepository nurseSupplyRequestRepository;

    @Autowired
    private com.hms.Backend.receptionist.service.InpatientService inpatientService;

    // ======= BED ENDPOINTS (for Nurse portal) =======

    @GetMapping("/beds")
    public ResponseEntity<?> getAllBeds(@RequestParam(required = false) String nurseId) {
        return ResponseEntity.ok(nursePatientService.getBedsForNurse(nurseId));
    }

    @PutMapping("/beds/{id}/status")
    public ResponseEntity<?> updateBedStatus(@PathVariable Long id, @RequestBody Map<String, String> body) {
        return bedRepository.findById(id)
                .map(bed -> {
                    bed.setStatus(body.get("status"));
                    return ResponseEntity.ok(bedRepository.save(bed));
                })
                .orElse(ResponseEntity.notFound().build());
    }

    // ======= PATIENT LIST ENDPOINT (for Nurse portal) =======

    @GetMapping("/patients")
    public ResponseEntity<List<com.hms.Backend.nurse.dto.NursePatientResponseDto>> getAllPatients(@RequestParam(required = false) String nurseId) {
        return ResponseEntity.ok(nursePatientService.getPatientsForNurse(nurseId));
    }

    @GetMapping("/outpatients-list")
    public ResponseEntity<List<com.hms.Backend.nurse.dto.NursePatientResponseDto>> getOutpatients(@RequestParam(required = false) String nurseId) {
        return ResponseEntity.ok(nursePatientService.getOutpatientsForNurse(nurseId));
    }

    // ======= DAILY NOTES ENDPOINTS (for Nurse portal) =======

    @GetMapping("/daily-notes")
    public ResponseEntity<List<NurseDailyNote>> getAllDailyNotes() {
        return ResponseEntity.ok(nurseDailyNoteRepository.findAll(org.springframework.data.domain.Sort.by(org.springframework.data.domain.Sort.Direction.DESC, "createdAt")));
    }

    @PostMapping("/daily-notes")
    public ResponseEntity<NurseDailyNote> createDailyNote(@RequestBody NurseDailyNote note) {
        return ResponseEntity.status(HttpStatus.CREATED).body(nurseDailyNoteRepository.save(note));
    }

    // ======= NOTIFICATIONS ENDPOINT (all notifications, no nurseId filter) =======

    @GetMapping("/notifications")
    public ResponseEntity<List<NurseNotification>> getAllNotifications() {
        return ResponseEntity.ok(nurseNotificationRepository.findAll(org.springframework.data.domain.Sort.by(org.springframework.data.domain.Sort.Direction.DESC, "createdAt")));
    }

    // ======= EXISTING ENDPOINTS =======

    @GetMapping("/dashboard/stats/{nurseId}")
    public ResponseEntity<Map<String, Object>> getDashboardStats(@PathVariable String nurseId) {
        return ResponseEntity.ok(nurseDashboardService.getDashboardStats(nurseId));
    }

    @GetMapping("/dashboard/stats")
    public ResponseEntity<Map<String, Object>> getGlobalDashboardStats(@RequestParam(required = false) String nurseId) {
        return ResponseEntity.ok(nurseDashboardService.getDashboardStats(nurseId));
    }

    @GetMapping("/dashboard/appointments")
    public ResponseEntity<List<com.hms.Backend.receptionist.model.PatientAppointment>> getDashboardAppointments(@RequestParam(required = false) String nurseId) {
        return ResponseEntity.ok(nurseDashboardService.getAppointments(nurseId));
    }

    @GetMapping("/vitals/patient/{patientId}")
    public ResponseEntity<List<NurseVitals>> getVitalsByPatient(
            @PathVariable String patientId,
            @RequestParam(required = false) String nurseId) {
        
        // WHY: Access control is enforced here to prevent nurses from viewing vitals 
        // of patients who are not currently assigned to their shift/unit.
        if (!nursePatientService.hasAccessToPatient(nurseId, patientId)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }
        return ResponseEntity.ok(nurseVitalsRepository.findByPatientIdOrderByRecordedAtDesc(patientId));
    }

    @PostMapping("/vitals")
    public ResponseEntity<NurseVitals> addVitals(@RequestBody NurseVitals vitals) {
        if (vitals == null || vitals.getPatientId() == null) {
            return ResponseEntity.badRequest().build();
        }
        return ResponseEntity.status(HttpStatus.CREATED).body(nurseVitalsRepository.save(vitals));
    }

    @PatchMapping("/vitals/patient/{patientId}/status")
    public ResponseEntity<?> updatePatientStatus(@PathVariable String patientId, @RequestBody Map<String, String> payload) {
        String newStatus = payload.get("status");
        List<NurseVitals> vitalsList = nurseVitalsRepository.findByPatientIdOrderByRecordedAtDesc(patientId);
        if (!vitalsList.isEmpty()) {
            NurseVitals latestVitals = vitalsList.get(0);
            latestVitals.setStatus(newStatus);
            nurseVitalsRepository.save(latestVitals);
            return ResponseEntity.ok(Map.of("message", "Status updated successfully", "newStatus", newStatus));
        } else {
            // If no vitals exist yet, create a baseline record just to hold the status
            NurseVitals baseline = new NurseVitals();
            baseline.setPatientId(patientId);
            baseline.setStatus(newStatus);
            baseline.setHeartRate("-");
            baseline.setBloodPressure("-");
            baseline.setTemperature("-");
            nurseVitalsRepository.save(baseline);
            return ResponseEntity.ok(Map.of("message", "Baseline status created successfully", "newStatus", newStatus));
        }
    }

    @GetMapping("/notes/patient/{patientId}")
    public ResponseEntity<List<NurseDailyNote>> getNotesByPatient(
            @PathVariable String patientId,
            @RequestParam(required = false) String nurseId) {
        
        // WHY: Notes contain sensitive clinical data; access is restricted to 
        // assigned personnel only to maintain patient confidentiality (HIPAA-like standard).
        if (!nursePatientService.hasAccessToPatient(nurseId, patientId)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }
        return ResponseEntity.ok(nurseDailyNoteRepository.findByPatientIdOrderByCreatedAtDesc(patientId));
    }

    @PostMapping("/notes")
    public ResponseEntity<NurseDailyNote> addNote(@RequestBody NurseDailyNote note) {
        if (note == null || note.getPatientId() == null) {
            return ResponseEntity.badRequest().build();
        }
        return ResponseEntity.status(HttpStatus.CREATED).body(nurseDailyNoteRepository.save(note));
    }

    @GetMapping("/notifications/{nurseId}")
    public ResponseEntity<List<NurseNotification>> getNotifications(@PathVariable String nurseId) {
        return ResponseEntity.ok(nurseNotificationRepository.findByNurseIdOrderByCreatedAtDesc(nurseId));
    }

    @PutMapping("/notifications/{id}/read")
    public ResponseEntity<Void> markAsRead(@PathVariable Long id) {
        nurseNotificationRepository.findById(id).ifPresent(n -> {
            n.setIsRead(true);
            nurseNotificationRepository.save(n);
        });
        return ResponseEntity.ok().build();
    }

    @GetMapping("/transfers/patient/{patientId}")
    public ResponseEntity<List<NurseTransfer>> getTransfersByPatient(@PathVariable String patientId) {
        return ResponseEntity.ok(nurseTransferRepository.findByPatientIdOrderByCreatedAtDesc(patientId));
    }

    @PostMapping("/transfers")
    public ResponseEntity<?> addTransfer(@RequestBody NurseTransfer transfer) {
        try {
            nursePatientService.transferPatient(transfer);
            return ResponseEntity.status(HttpStatus.CREATED).body(nurseTransferRepository.save(transfer));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(e.getMessage());
        }
    }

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

    @GetMapping("/inpatient/visits/patient/{patientId}")
    public ResponseEntity<List<NurseInpatientVisit>> getVisitsByPatient(@PathVariable String patientId) {
        return ResponseEntity.ok(nurseInpatientVisitService.getVisitsByPatientId(patientId));
    }

    @PostMapping("/inpatient/visits")
    public ResponseEntity<NurseInpatientVisit> addVisit(@RequestBody NurseInpatientVisit visit) {
        return ResponseEntity.status(HttpStatus.CREATED).body(nurseInpatientVisitService.saveVisit(visit));
    }

    @DeleteMapping("/inpatient/visits/{id}")
    public ResponseEntity<Void> deleteVisit(@PathVariable Long id) {
        nurseInpatientVisitService.deleteVisit(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/inpatient/services/patient/{patientId}")
    public ResponseEntity<List<NurseExtraService>> getServicesByPatient(@PathVariable String patientId) {
        return ResponseEntity.ok(nurseExtraServiceService.getServicesByPatientId(patientId));
    }

    @PostMapping("/inpatient/services")
    public ResponseEntity<NurseExtraService> addService(@RequestBody NurseExtraService service) {
        return ResponseEntity.status(HttpStatus.CREATED).body(nurseExtraServiceService.saveService(service));
    }

    @DeleteMapping("/inpatient/services/{id}")
    public ResponseEntity<Void> deleteService(@PathVariable Long id) {
        nurseExtraServiceService.deleteService(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/inpatient/service-types")
    public ResponseEntity<List<AdminServiceNursePricing>> getServiceTypes() {
        List<AdminServiceNursePricing> nursingServices =
            adminServiceNursePricingRepository.findBySectionSectionKeyIgnoreCaseOrderByDisplayOrderAscIdAsc("nursing_services");
        return ResponseEntity.ok(nursingServices);
    }

    @GetMapping("/inpatient/billing/{patientId}")
    public ResponseEntity<Map<String, Object>> getBillingBreakdown(@PathVariable String patientId) {
        return ResponseEntity.ok(nurseInpatientBillingService.getBillingBreakdown(patientId));
    }

    @GetMapping("/inpatient/{patientId}")
    public ResponseEntity<com.hms.Backend.nurse.dto.NursePatientResponseDto> getInpatientById(@PathVariable String patientId) {
        com.hms.Backend.nurse.dto.NursePatientResponseDto patient = nursePatientService.getPatientById(patientId);
        if (patient == null) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(patient);
    }

    // ======= OT BOOKING ENDPOINTS =======

    @GetMapping("/ot-bookings")
    public ResponseEntity<List<OTBooking>> getAllOTBookings() {
        return ResponseEntity.ok(otBookingRepository.findAll());
    }

    @PostMapping("/ot-bookings")
    public ResponseEntity<OTBooking> createOTBooking(@RequestBody OTBooking booking) {
        OTBooking saved = otBookingRepository.save(booking);
        return new ResponseEntity<>(saved, HttpStatus.CREATED);
    }

    @DeleteMapping("/ot-bookings/{id}")
    public ResponseEntity<Void> deleteOTBooking(@PathVariable Long id) {
        if (!otBookingRepository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        otBookingRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    // ======= DISCHARGE CHECKLIST ENDPOINTS =======

    @GetMapping("/discharge-checklist/{patientId}")
    public ResponseEntity<DischargeChecklist> getDischargeChecklist(@PathVariable String patientId) {
        Optional<DischargeChecklist> checklistOpt = dischargeChecklistRepository.findByPatientId(patientId);
        if (checklistOpt.isPresent()) {
            return ResponseEntity.ok(checklistOpt.get());
        }
        DischargeChecklist defaultChecklist = new DischargeChecklist();
        defaultChecklist.setPatientId(patientId);
        return ResponseEntity.ok(defaultChecklist);
    }

    @PostMapping("/discharge-checklist")
    public ResponseEntity<DischargeChecklist> saveOrUpdateDischargeChecklist(@RequestBody DischargeChecklist checklist) {
        Optional<DischargeChecklist> existingOpt = dischargeChecklistRepository.findByPatientId(checklist.getPatientId());
        
        DischargeChecklist toSave;
        if (existingOpt.isPresent()) {
            toSave = existingOpt.get();
            toSave.setMarkedForDischarge(checklist.getMarkedForDischarge());
            toSave.setMarkedForDischargeBy(checklist.getMarkedForDischargeBy());
            toSave.setMarkedForDischargeAt(checklist.getMarkedForDischargeAt());
            
            toSave.setPharmacyClearance(checklist.getPharmacyClearance());
            toSave.setPharmacyClearanceBy(checklist.getPharmacyClearanceBy());
            toSave.setPharmacyClearanceAt(checklist.getPharmacyClearanceAt());
            
            toSave.setBillingClearance(checklist.getBillingClearance());
            toSave.setBillingClearanceBy(checklist.getBillingClearanceBy());
            toSave.setBillingClearanceAt(checklist.getBillingClearanceAt());
            
            toSave.setPhysicalDischarge(checklist.getPhysicalDischarge());
            toSave.setPhysicalDischargeBy(checklist.getPhysicalDischargeBy());
            toSave.setPhysicalDischargeAt(checklist.getPhysicalDischargeAt());
            
            toSave.setClinicalSummary(checklist.getClinicalSummary());
            toSave.setHomeCareInstructions(checklist.getHomeCareInstructions());
            toSave.setDischargeType(checklist.getDischargeType());
            toSave.setDischargeDate(checklist.getDischargeDate());
        } else {
            toSave = checklist;
        }

        DischargeChecklist saved = dischargeChecklistRepository.save(toSave);

        // If physical discharge is completed, trigger discharge in Inpatient database
        if (Boolean.TRUE.equals(saved.getPhysicalDischarge())) {
            Optional<Inpatient> inpatientOpt = inpatientRepository.findFirstByPatientIdAndStatusNotOrderByCreatedAtDesc(saved.getPatientId(), "DISCHARGED");
            if (inpatientOpt.isPresent()) {
                inpatientService.dischargeInpatient(inpatientOpt.get().getId());
            }
        }

        return ResponseEntity.ok(saved);
    }

    // ======= INVENTORY ENDPOINTS =======
    @GetMapping("/inventory")
    public ResponseEntity<List<NurseInventoryItem>> getInventoryItems() {
        return ResponseEntity.ok(nurseInventoryRepository.findAll());
    }

    @GetMapping("/inventory/supply-requests")
    public ResponseEntity<List<NurseSupplyRequest>> getSupplyRequests() {
        return ResponseEntity.ok(nurseSupplyRequestRepository.findAllByOrderByCreatedAtDesc());
    }

    // ======= PHYSICIANS ENDPOINTS (Mocked for Nurse Portal alignment) =======
    @GetMapping("/physicians-directory")
    public ResponseEntity<List<Map<String, Object>>> getPhysiciansDirectory() {
        return ResponseEntity.ok(List.of(
            Map.of(
                "name", "Dr. Jonathan Kim",
                "specialty", "Cardiology",
                "department", "Cardiology",
                "status", "Available",
                "wardRoom", "Ward 3A Room 312",
                "contact", "0777857485"
            ),
            Map.of(
                "name", "Dr. Jonathan Kim",
                "specialty", "Cardiology",
                "department", "Cardiology",
                "status", "Available",
                "wardRoom", "Ward 3A Room 312",
                "contact", "0777857485"
            ),
            Map.of(
                "name", "Dr. Jonathan Kim",
                "specialty", "Cardiology",
                "department", "Cardiology",
                "status", "Available",
                "wardRoom", "Ward 3A Room 312",
                "contact", "0777857485"
            ),
            Map.of(
                "name", "Dr. Jonathan Kim",
                "specialty", "Cardiology",
                "department", "Cardiology",
                "status", "Available",
                "wardRoom", "Ward 3A Room 312",
                "contact", "0777857485"
            )
        ));
    }

    @GetMapping("/physicians/on-call")
    public ResponseEntity<List<Map<String, Object>>> getOnCallDoctors() {
        return ResponseEntity.ok(List.of(
            Map.of("name", "Dr. Michael Brown", "specialty", "Cardiology", "status", "ON CALL"),
            Map.of("name", "Dr. Aisha Rahman", "specialty", "Intensivist", "status", "ON CALL"),
            Map.of("name", "Dr. Daniel Silva", "specialty", "General Medicine", "status", "ON DUTY"),
            Map.of("name", "Dr. Neha Kapoor", "specialty", "Pediatrics", "status", "ON CALL")
        ));
    }

    @GetMapping("/physicians/communications")
    public ResponseEntity<List<Map<String, Object>>> getRecentCommunications() {
        return ResponseEntity.ok(List.of(
            Map.of("doctor", "Dr. Priya Nair", "time", "10:45 AM", "message", "ICU bed 4 patient status updated. Continue monitoring vitals."),
            Map.of("doctor", "Dr. Arjun Patel", "time", "09:32 AM", "message", "Please review lab results for Room 418 and advise.")
        ));
    }
}
