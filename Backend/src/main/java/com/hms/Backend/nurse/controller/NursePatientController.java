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
import com.hms.Backend.nurse.service.NurseSupplyRequestService;
import com.hms.Backend.admin.model.AdminServiceNursePricing;
import com.hms.Backend.admin.repository.AdminServiceNursePricingRepository;
import com.hms.Backend.pharmacist.repository.MedicineRepository;
import com.hms.Backend.receptionist.repository.InpatientRepository;
import com.hms.Backend.receptionist.model.Inpatient;
import com.hms.Backend.receptionist.repository.PatientRegistrationRepository;
import com.hms.Backend.receptionist.model.PatientRegistration;
import com.hms.Backend.admin.model.Doctor;
import com.hms.Backend.admin.repository.DoctorRepository;
import org.springframework.beans.factory.annotation.Autowired;
import java.util.stream.Collectors;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.security.Principal;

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
    private com.hms.Backend.nurse.service.NurseContextService nurseContextService;

    @Autowired
    private NurseTransferRepository nurseTransferRepository;

    @Autowired
    private NurseRepository nurseRepository;

    @Autowired
    private InpatientRepository inpatientRepository;

    @Autowired
    private com.hms.Backend.doctor.repository.DoctorInpatientRepository doctorInpatientRepository;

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
    private NurseTaskRepository nurseTaskRepository;

    @Autowired
    private NurseInventoryRepository nurseInventoryRepository;

    @Autowired
    private NurseSupplyRequestRepository nurseSupplyRequestRepository;

    @Autowired
    private NurseSupplyRequestService nurseSupplyRequestService;

    @Autowired
    private com.hms.Backend.receptionist.service.InpatientService inpatientService;

    @Autowired
    private PatientRegistrationRepository patientRegistrationRepository;

    @Autowired
    private DoctorRepository doctorRepository;

    @Autowired
    private com.hms.Backend.admin.repository.NurseRoomAssignmentRepository nurseRoomAssignmentRepository;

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
    public ResponseEntity<List<com.hms.Backend.nurse.dto.NursePatientResponseDto>> getAllPatients(
            @RequestParam(required = false) String assignedTo,
            @RequestParam(required = false) String filter) {
        // Fetch patients based on assigned nurse if provided, otherwise all
        List<com.hms.Backend.nurse.dto.NursePatientResponseDto> patients = nursePatientService.getPatientsForNurse(assignedTo);
        // Apply filter for urgent/critical patients if requested
        if (filter != null && filter.equalsIgnoreCase("urgent")) {
            patients = patients.stream()
                    .filter(p -> {
                        String status = p.getStatus();
                        return status != null && (status.equalsIgnoreCase("Urgent") || status.equalsIgnoreCase("Critical"));
                    })
                    .collect(java.util.stream.Collectors.toList());
        }
        return ResponseEntity.ok(patients);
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
    public ResponseEntity<?> createDailyNote(@RequestBody NurseDailyNote note, Principal principal) {
        // Enforce active duty
        if (principal != null && principal.getName() != null && !principal.getName().trim().isEmpty()) {
            nurseContextService.requireActiveDuty(principal.getName());
        }

        // Derive canonical context from authenticated principal
        if (principal != null && principal.getName() != null && !principal.getName().trim().isEmpty()) {
            try {
                com.hms.Backend.nurse.dto.NurseContextDto context = nurseContextService.getContextForNurse(principal.getName());
                note.setNurseId(context.getNurseId());
                note.setNurseName(context.getNurseName());
                note.setWardBed(context.getAssignedWardCode());
            } catch (Exception e) {
                // If context resolution fails, we still set the nurseId to the principal name
                note.setNurseId(principal.getName());
            }
        }
        
        // Enforce backend timestamp
        note.setCreatedAt(java.time.LocalDateTime.now());
        
        // Sanitize rich text HTML content
        String sanitizedContent = com.hms.Backend.util.HtmlSanitizerUtil.sanitize(note.getNoteContent());
        
        // Reject if sanitized content is completely empty (e.g. only malicious scripts were submitted)
        String strippedText = sanitizedContent != null ? sanitizedContent.replaceAll("<[^>]*>", "").replace("&nbsp;", "") : "";
        // Remove all whitespaces, tabs, newlines, and zero-width invisible characters
        strippedText = strippedText.replaceAll("[\\s\\u200B\\u200C\\u200D\\uFEFF]+", "");
        
        if (strippedText.isEmpty()) {
            return ResponseEntity.status(org.springframework.http.HttpStatus.BAD_REQUEST).body("Invalid or empty note content after sanitization.");
        }
        
        note.setNoteContent(sanitizedContent);

        return ResponseEntity.status(org.springframework.http.HttpStatus.CREATED).body(nurseDailyNoteRepository.save(note));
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
        if (!nursePatientService.canViewPatient(nurseId, patientId)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }
        return ResponseEntity.ok(nurseVitalsRepository.findByPatientIdOrderByRecordedAtDesc(patientId));
    }

    @PostMapping("/vitals")
    public ResponseEntity<?> addVitals(@RequestBody NurseVitals vitals, Principal principal) {
        if (vitals == null || vitals.getPatientId() == null) {
            return ResponseEntity.badRequest().body(Map.of("message", "Invalid payload or missing patientId."));
        }
        
        if (principal != null && principal.getName() != null && !principal.getName().trim().isEmpty()) {
            nurseContextService.requireActiveDuty(principal.getName());
        }
        
        // 1. Audit trail
        if (principal != null && principal.getName() != null && !principal.getName().trim().isEmpty()) {
            vitals.setNurseId(principal.getName());
            if (!nursePatientService.canModifyPatient(principal.getName(), vitals.getPatientId())) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", "Access denied."));
            }
        } else {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", "Unauthenticated."));
        }

        // 2. Validation (Optional fields but if provided, must be in range)
        if (vitals.getTemperature() != null && !vitals.getTemperature().trim().isEmpty()) {
            try {
                float temp = Float.parseFloat(vitals.getTemperature());
                if (temp < 90 || temp > 110) return ResponseEntity.badRequest().body(Map.of("message", "Temperature must be between 90 and 110 °F."));
            } catch (NumberFormatException e) {
                return ResponseEntity.badRequest().body(Map.of("message", "Invalid temperature value."));
            }
        }
        
        if (vitals.getHeartRate() != null && !vitals.getHeartRate().trim().isEmpty()) {
            try {
                int hr = Integer.parseInt(vitals.getHeartRate());
                if (hr < 30 || hr > 220) return ResponseEntity.badRequest().body(Map.of("message", "Pulse rate must be between 30 and 220 bpm."));
            } catch (NumberFormatException e) {
                return ResponseEntity.badRequest().body(Map.of("message", "Invalid pulse rate."));
            }
        }

        if (vitals.getGlucose() != null && !vitals.getGlucose().trim().isEmpty()) {
            try {
                float glucose = Float.parseFloat(vitals.getGlucose());
                if (glucose < 40 || glucose > 600) return ResponseEntity.badRequest().body(Map.of("message", "Blood glucose must be between 40 and 600 mg/dL."));
            } catch (NumberFormatException e) {
                return ResponseEntity.badRequest().body(Map.of("message", "Invalid glucose value."));
            }
        }

        if (vitals.getSpo2() != null && !vitals.getSpo2().trim().isEmpty()) {
            try {
                float spo2 = Float.parseFloat(vitals.getSpo2());
                if (spo2 < 50 || spo2 > 100) return ResponseEntity.badRequest().body(Map.of("message", "SPO2 must be between 50 and 100 %."));
            } catch (NumberFormatException e) {
                return ResponseEntity.badRequest().body(Map.of("message", "Invalid SPO2 value."));
            }
        }

        if (vitals.getBloodPressure() != null && !vitals.getBloodPressure().trim().isEmpty()) {
            String bp = vitals.getBloodPressure().trim();
            if (!bp.matches("^\\d{2,3}/\\d{2,3}$")) {
                return ResponseEntity.badRequest().body(Map.of("message", "Blood pressure must be in SYS/DIA format (e.g., 120/80)."));
            }
            String[] parts = bp.split("/");
            int sys = Integer.parseInt(parts[0]);
            int dia = Integer.parseInt(parts[1]);
            if (sys < 70 || sys > 250 || dia < 40 || dia > 150) {
                return ResponseEntity.badRequest().body(Map.of("message", "Invalid blood pressure range."));
            }
        }

        NurseVitals savedVitals = nurseVitalsRepository.save(vitals);
        
        // Sync status to the global DoctorInpatient record
        java.util.Optional<com.hms.Backend.doctor.model.DoctorInpatient> patientOpt = 
            doctorInpatientRepository.findFirstByPatientIdOrderByIdDesc(vitals.getPatientId());
        if (patientOpt.isPresent()) {
            com.hms.Backend.doctor.model.DoctorInpatient patient = patientOpt.get();
            patient.setStatus(vitals.getStatus());
            doctorInpatientRepository.save(patient);
        }
        
        return ResponseEntity.status(HttpStatus.CREATED).body(savedVitals);
    }

    @PatchMapping("/vitals/patient/{patientId}/status")
    public ResponseEntity<?> updatePatientStatus(@PathVariable String patientId, @RequestBody Map<String, String> payload, Principal principal) {
        if (principal == null || principal.getName() == null || principal.getName().trim().isEmpty()) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", "Unauthenticated."));
        }
        if (!nursePatientService.canModifyPatient(principal.getName(), patientId)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", "Access denied."));
        }

        String newStatus = payload.get("status");
        if (newStatus == null) return ResponseEntity.badRequest().body(Map.of("message", "Missing status."));
        
        List<String> allowedStatuses = java.util.Arrays.asList("Critical", "Urgent", "Stable", "Normal", "Not Assessed");
        if (!allowedStatuses.contains(newStatus)) {
            return ResponseEntity.badRequest().body(Map.of("message", "Invalid clinical status. Cannot change admission state."));
        }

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
        if (!nursePatientService.canViewPatient(nurseId, patientId)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }
        return ResponseEntity.ok(nurseDailyNoteRepository.findByPatientIdOrderByCreatedAtDesc(patientId));
    }

    @PostMapping("/notes")
    public ResponseEntity<NurseDailyNote> addNote(@RequestBody NurseDailyNote note, Principal principal) {
        if (principal != null && principal.getName() != null && !principal.getName().trim().isEmpty()) {
            nurseContextService.requireActiveDuty(principal.getName());
            if (note == null || note.getPatientId() == null) {
                return ResponseEntity.badRequest().build();
            }
            if (!nursePatientService.canModifyPatient(principal.getName(), note.getPatientId())) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
            }
        } else {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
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

        // Security Fix: Nurses are NO LONGER permitted to execute physical discharge.
        // Force the value to false so it does not persist a misleading state.
        toSave.setPhysicalDischarge(false);
        toSave.setPhysicalDischargeBy(null);
        toSave.setPhysicalDischargeAt(null);

        DischargeChecklist saved = dischargeChecklistRepository.save(toSave);

        // Security Fix: Nurses are NO LONGER permitted to execute physical discharge.
        // Physical discharge must be handled by Receptionist/Admin via Doctor's order.
        // The frontend checkbox only records the checklist status.
        // if (Boolean.TRUE.equals(saved.getPhysicalDischarge())) {
        //     Optional<Inpatient> inpatientOpt = inpatientRepository.findFirstByPatientIdAndStatusNotOrderByCreatedAtDesc(saved.getPatientId(), "DISCHARGED");
        //     if (inpatientOpt.isPresent()) {
        //         inpatientService.dischargeInpatient(inpatientOpt.get().getId());
        //     }
        // }

        return ResponseEntity.ok(saved);
    }

    // ======= INVENTORY ENDPOINTS =======
    @GetMapping("/inventory")
    public ResponseEntity<List<NurseInventoryItem>> getInventoryItems(Principal principal) {
        if (principal == null || principal.getName() == null || principal.getName().trim().isEmpty()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        String nurseId = principal.getName();
        List<NurseInventoryItem> ownedInventory = nurseInventoryRepository.findByOwnerNurseIdOrderByLastUpdatedDesc(nurseId);

        if (ownedInventory.isEmpty()) {
            java.util.Set<String> approvedItemNames = nurseSupplyRequestRepository.findAllByOrderByRequestedAtDesc().stream()
                    .filter(req -> nurseId.equals(req.getRequesterNurseId()))
                    .filter(req -> "APPROVED".equalsIgnoreCase(req.getStatus()))
                    .map(NurseSupplyRequest::getItemName)
                    .filter(name -> name != null && !name.trim().isEmpty())
                    .map(name -> name.trim().toLowerCase())
                    .collect(java.util.stream.Collectors.toSet());

            if (!approvedItemNames.isEmpty()) {
                List<NurseInventoryItem> legacyInventory = nurseInventoryRepository.findAll().stream()
                        .filter(item -> item.getOwnerNurseId() == null || item.getOwnerNurseId().trim().isEmpty())
                        .filter(item -> item.getItemName() != null && approvedItemNames.contains(item.getItemName().trim().toLowerCase()))
                        .collect(java.util.stream.Collectors.toList());

                legacyInventory.forEach(item -> item.setOwnerNurseId(nurseId));
                nurseInventoryRepository.saveAll(legacyInventory);
                ownedInventory = nurseInventoryRepository.findByOwnerNurseIdOrderByLastUpdatedDesc(nurseId);
            }
        }

        return ResponseEntity.ok(ownedInventory);
    }

    @PostMapping("/inventory/{id}/return-equipment")
    public ResponseEntity<?> returnEquipmentToAdmin(
            @PathVariable Long id,
            @RequestParam Integer quantity) {
        try {
            return ResponseEntity.ok(nurseSupplyRequestService.returnEquipmentToAdmin(id, quantity));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @GetMapping("/inventory/supply-requests")
    public ResponseEntity<List<NurseSupplyRequest>> getSupplyRequests() {
        return ResponseEntity.ok(nurseSupplyRequestRepository.findAllByOrderByRequestedAtDesc());
    }

    // ======= PHYSICIANS ENDPOINTS (Connected to Database) =======
    @GetMapping("/physicians-directory")
    public ResponseEntity<List<Map<String, Object>>> getPhysiciansDirectory() {
        List<Doctor> doctors = doctorRepository.findAll();
        List<Map<String, Object>> list = doctors.stream().map(d -> {
            Map<String, Object> map = new java.util.HashMap<>();
            map.put("name", d.getName());
            map.put("specialty", d.getSpecialization());
            map.put("department", d.getSpecialization());
            map.put("status", d.getStatus());
            map.put("wardRoom", d.getWardNumber() != null && !d.getWardNumber().isEmpty() ? "Ward " + d.getWardNumber() : "General Clinic");
            map.put("contact", d.getPhone());
            return map;
        }).collect(Collectors.toList());
        return ResponseEntity.ok(list);
    }

    @GetMapping("/physicians/on-call")
    public ResponseEntity<List<Map<String, Object>>> getOnCallDoctors() {
        List<Doctor> doctors = doctorRepository.findAll();
        List<Map<String, Object>> list = doctors.stream().map(d -> {
            Map<String, Object> map = new java.util.HashMap<>();
            map.put("name", d.getName());
            map.put("specialty", d.getSpecialization());
            map.put("status", "Available".equalsIgnoreCase(d.getStatus()) ? "ON DUTY" : "ON CALL");
            return map;
        }).collect(Collectors.toList());
        return ResponseEntity.ok(list);
    }

    @GetMapping("/physicians/communications")
    public ResponseEntity<List<Map<String, Object>>> getRecentCommunications() {
        List<NurseNotification> notifications = nurseNotificationRepository.findAll(
            org.springframework.data.domain.Sort.by(org.springframework.data.domain.Sort.Direction.DESC, "createdAt")
        );
        List<Map<String, Object>> list = notifications.stream().map(n -> {
            Map<String, Object> map = new java.util.HashMap<>();
            map.put("doctor", "Dr. " + (n.getType() != null && !n.getType().isEmpty() ? n.getType() : "Attending"));
            map.put("time", n.getCreatedAt() != null ? n.getCreatedAt().toLocalTime().toString().substring(0, 5) : "Just Now");
            map.put("message", n.getDetail());
            return map;
        }).collect(Collectors.toList());

        return ResponseEntity.ok(list);
    }

    @GetMapping("/shift-assignments")
    public ResponseEntity<?> getShiftAssignments() {
        java.time.LocalDate today = java.time.LocalDate.now();
        List<com.hms.Backend.admin.model.NurseRoomAssignment> assignments = 
                nurseRoomAssignmentRepository.findActiveAssignmentsOnDate(today);
        
        List<Map<String, Object>> result = assignments.stream().map(a -> {
            Map<String, Object> map = new java.util.HashMap<>();
            map.put("id", a.getId());
            map.put("nurseId", a.getNurseId());
            
            // Look up nurse name
            Optional<com.hms.Backend.admin.model.Nurse> nurseOpt = nurseRepository.findByNurseId(a.getNurseId());
            String name = nurseOpt.isPresent() ? nurseOpt.get().getName() : a.getNurseId();
            map.put("name", name);
            
            // Initials
            String initials = "";
            if (name != null && !name.isEmpty()) {
                String[] parts = name.split(" ");
                if (parts.length > 0) initials += parts[0].substring(0, 1).toUpperCase();
                if (parts.length > 1) initials += parts[1].substring(0, 1).toUpperCase();
            }
            map.put("initials", initials);
            map.put("role", nurseOpt.isPresent() ? "RN" : "Staff Nurse");
            map.put("rooms", List.of(a.getRoomNumber()));
            map.put("status", nurseOpt.isPresent() ? nurseOpt.get().getStatus() : "Active");
            map.put("shift", a.getShiftLabel());
            return map;
        }).collect(Collectors.toList());
        
        return ResponseEntity.ok(result);
    }


    // ======= ADMISSIONS FORM HANDLING (Connected to Database) =======
    @PostMapping("/admissions/complete")
    @jakarta.transaction.Transactional
    public ResponseEntity<?> completeAdmission(@RequestBody Map<String, Object> payload) {
        // Direct admission blocked. 
        // Must be handled via Doctor Request workflow by Head Nurse.
        return ResponseEntity.status(HttpStatus.FORBIDDEN)
            .body("Access Denied: Patient admission is handled by Head Nurse after doctor request.");
        /*
        try {
            String patientId = (String) payload.get("patientId");
            String fullName = (String) payload.get("fullName");
            String gender = (String) payload.get("gender");
            String dob = (String) payload.get("dob");
            String admissionDate = (String) payload.get("admissionDate");
            String department = (String) payload.get("department");
            String wardBed = (String) payload.get("wardBed");
            String admissionReason = (String) payload.get("admissionReason");
            String heartRate = (String) payload.get("heartRate");
            String bloodPressure = (String) payload.get("bloodPressure");
            String spo2 = (String) payload.get("spo2");
            String allergies = (String) payload.get("allergies");
            String infectionRisk = (String) payload.get("infectionRisk");

            if (patientId == null || patientId.isEmpty() || fullName == null || fullName.isEmpty()) {
                return ResponseEntity.badRequest().body("Patient ID and Full Name are required");
            }

            // 1. Patient Registration (find or create)
            Optional<PatientRegistration> regOpt = patientRegistrationRepository.findByPatientId(patientId);
            PatientRegistration reg;
            if (regOpt.isPresent()) {
                reg = regOpt.get();
            } else {
                reg = new PatientRegistration();
                reg.setPatientId(patientId);
                reg.setNic(String.valueOf(System.currentTimeMillis()).substring(0, 9) + "V");
            }
            reg.setName(fullName);
            reg.setGender(gender);
            reg.setAge(45);
            patientRegistrationRepository.save(reg);

            // 2. Inpatient Admission
            Inpatient inpatient = new Inpatient();
            inpatient.setPatientId(patientId);
            inpatient.setPatientName(fullName);
            inpatient.setDiagnosis(admissionReason != null ? admissionReason : "Admission Intake");
            inpatient.setWard(department);
            inpatient.setRoom(wardBed);
            inpatient.setAdmissionDate(admissionDate);
            inpatient.setStatus("ADMITTED");
            inpatientRepository.save(inpatient);

            // 3. Vitals
            NurseVitals vitals = new NurseVitals();
            vitals.setPatientId(patientId);
            vitals.setHeartRate(heartRate != null && !heartRate.isEmpty() ? heartRate : "-");
            vitals.setBloodPressure(bloodPressure != null && !bloodPressure.isEmpty() ? bloodPressure : "-");
            vitals.setSpo2(spo2 != null && !spo2.isEmpty() ? spo2 : "-");
            vitals.setNotes("Allergies: " + (allergies != null ? allergies : "None") + ", Infection Risk: " + (infectionRisk != null ? infectionRisk : "LOW"));
            vitals.setStatus("Stable");
            nurseVitalsRepository.save(vitals);

            // 4. Update Bed Status to Occupied
            if (wardBed != null && !wardBed.isEmpty()) {
                int bedNum = 0;
                try {
                    String cleaned = wardBed.replaceAll("[^\\d]", "");
                    if (!cleaned.isEmpty()) {
                        bedNum = Integer.parseInt(cleaned);
                    }
                } catch (Exception e) {}

                if (bedNum > 0) {
                    Optional<Bed> bedOpt = bedRepository.findByWardUnitAndBedNumber(department, bedNum);
                    if (bedOpt.isPresent()) {
                        Bed bed = bedOpt.get();
                        bed.setStatus("Occupied");
                        bed.setPatientName(fullName);
                        bedRepository.save(bed);
                    }
                }
            }

            return ResponseEntity.ok(Map.of("message", "Admission completed successfully", "patientId", patientId));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(e.getMessage());
        }
        */
    }

    @PostMapping("/admissions/save-draft")
    public ResponseEntity<?> saveAdmissionDraft(@RequestBody Map<String, Object> payload) {
        return ResponseEntity.status(HttpStatus.FORBIDDEN).body("Access Denied: Patient admission is handled by Head Nurse.");
    }

   
    @PutMapping("/patients/{patientId}/assign-bed")
    public ResponseEntity<?> assignBedToPatient(
            @PathVariable String patientId,
            @RequestBody Map<String, String> payload,
            @RequestHeader(value = "Authorization", required = false) String token,
            Principal principal) {
        try {
            if (principal != null && principal.getName() != null && !principal.getName().trim().isEmpty()) {
                nurseContextService.requireActiveDuty(principal.getName());
            }

            String bedNumber = payload.get("bed");
            if (bedNumber == null || bedNumber.trim().isEmpty()) {
                return ResponseEntity.badRequest().body(Map.of("message", "Bed number is required"));
            }
            nursePatientService.assignBedToPatient(patientId, bedNumber, token);
            return ResponseEntity.ok(Map.of("message", "Bed assigned successfully"));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        } catch (com.hms.Backend.nurse.exception.NurseDutyException e) {
            throw e;
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(Map.of("message", e.getMessage()));
        }
    }

    @PutMapping("/patients/{patientId}/move-bed")
    public ResponseEntity<?> moveBedWithinWard(
            @PathVariable String patientId,
            @RequestBody Map<String, String> payload,
            @RequestHeader(value = "Authorization", required = false) String token,
            Principal principal) {
        try {
            if (principal != null && principal.getName() != null && !principal.getName().trim().isEmpty()) {
                nurseContextService.requireActiveDuty(principal.getName());
            }

            String toBed = payload.get("toBed");
            if (toBed == null || toBed.trim().isEmpty()) {
                return ResponseEntity.badRequest().body(Map.of("message", "Destination bed is required"));
            }
            nursePatientService.moveBedWithinWard(patientId, toBed, token);
            return ResponseEntity.ok(Map.of("message", "Patient moved successfully"));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        } catch (com.hms.Backend.nurse.exception.NurseDutyException e) {
            throw e;
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(Map.of("message", e.getMessage()));
        }
    } // ======= NURSE TASKS ENDPOINTS =======
    @GetMapping("/tasks")
    public ResponseEntity<List<NurseTask>> getTasks(@RequestParam(required = false) String nurseId) {
        String queryNurseId = (nurseId == null || nurseId.trim().isEmpty()) ? "nurse" : nurseId;
        List<NurseTask> tasks = nurseTaskRepository.findByNurseIdOrderByCreatedAtAsc(queryNurseId);
        
        // Dynamically fetch actual assigned patients for this nurse
        List<com.hms.Backend.nurse.dto.NursePatientResponseDto> patients = nursePatientService.getPatientsForNurse(queryNurseId);
        
        boolean addedNewTasks = false;
        
        if (patients != null && !patients.isEmpty()) {
            for (com.hms.Backend.nurse.dto.NursePatientResponseDto patient : patients) {
                String bedOrRoom = patient.getBed() != null ? patient.getBed() : (patient.getRoom() != null ? patient.getRoom() : "Ward");
                String expectedSubtitle = "Bed " + bedOrRoom + " - " + patient.getPatientName();
                
                // Check if an initial task for this patient already exists (to avoid duplicates)
                boolean exists = tasks.stream().anyMatch(t -> 
                    t.getSubtitle() != null && t.getSubtitle().equals(expectedSubtitle)
                );
                
                if (!exists) {
                    NurseTask t = new NurseTask();
                    t.setNurseId(queryNurseId);
                    t.setTaskTime("Pending"); 
                    t.setTitle("Initial Assessment & Vitals");
                    t.setSubtitle(expectedSubtitle);
                    t.setCompleted(false);
                    
                    nurseTaskRepository.save(t);
                    addedNewTasks = true;
                }
            }
        }
        
        // Note: If no patients are assigned, tasks will be completely empty (correct behavior)
        
        if (addedNewTasks) {
            // Re-fetch to guarantee ID assignments and correct ordering
            tasks = nurseTaskRepository.findByNurseIdOrderByCreatedAtAsc(queryNurseId);
        }
        
        return ResponseEntity.ok(tasks);
    }

    @PostMapping("/tasks")
    public ResponseEntity<NurseTask> createTask(@RequestBody NurseTask task) {
        if (task.getNurseId() == null || task.getNurseId().trim().isEmpty()) {
            task.setNurseId("nurse");
        }
        if (task.getTaskTime() == null || task.getTaskTime().trim().isEmpty()) {
            task.setTaskTime("12:00 PM");
        }
        return ResponseEntity.status(HttpStatus.CREATED).body(nurseTaskRepository.save(task));
    }

    @PutMapping("/tasks/{id}/toggle")
    public ResponseEntity<?> toggleTask(@PathVariable Long id) {
        return nurseTaskRepository.findById(id)
                .map(task -> {
                    task.setCompleted(!task.getCompleted());
                    return ResponseEntity.ok(nurseTaskRepository.save(task));
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/tasks/{id}")
    public ResponseEntity<Void> deleteTask(@PathVariable Long id) {
        if (!nurseTaskRepository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        nurseTaskRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }
}
