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
import com.hms.Backend.nurse.service.NurseExtraServiceService;
import com.hms.Backend.nurse.service.NurseInpatientVisitService;
import com.hms.Backend.nurse.service.NurseInpatientBillingService;
import com.hms.Backend.admin.model.AdminServiceNursePricing;
import com.hms.Backend.admin.repository.AdminServiceLabNursePricingSectionRepository;
import com.hms.Backend.admin.repository.AdminServiceNursePricingRepository;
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

    @Autowired
    private NurseMedicationAdministrationRepository nurseMedicationAdministrationRepository;

    @Autowired
    private com.hms.Backend.nurse.service.NurseMedicationAdministrationService nurseMedicationAdministrationService;

    @Autowired
    private NurseLabRequestRepository nurseLabRequestRepository;

    @Autowired
    private NurseLabResultRepository nurseLabResultRepository;

    @Autowired
    private com.hms.Backend.nurse.service.NurseLabIntegrationService nurseLabIntegrationService;

    @Autowired
    private NurseDoctorMessageRepository nurseDoctorMessageRepository;

    @Autowired
    private NurseTransferApprovalRepository nurseTransferApprovalRepository;

    @Autowired
    private com.hms.Backend.nurse.service.NurseDoctorCoordinationService nurseDoctorCoordinationService;

    @Autowired
    private NurseExtraServiceService nurseExtraServiceService;

    @Autowired
    private NurseInpatientVisitService nurseInpatientVisitService;

    @Autowired
    private NurseInpatientBillingService nurseInpatientBillingService;

    @Autowired
    private AdminServiceNursePricingRepository adminServiceNursePricingRepository;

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
    //  DASHBOARD STATS & APPOINTMENTS
    // ═══════════════════════════════════════════
    @GetMapping("/dashboard/stats")
    public ResponseEntity<Map<String, Object>> getDashboardStats(@RequestParam(required = false) String nurseId) {
        return ResponseEntity.ok(nurseDashboardService.getDashboardStats(nurseId));
    }

    @GetMapping("/dashboard/appointments")
    public ResponseEntity<List<com.hms.Backend.receptionist.model.PatientAppointment>> getDashboardAppointments(@RequestParam(required = false) String nurseId) {
        return ResponseEntity.ok(nurseDashboardService.getAppointments(nurseId));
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
        if (request.isEmergencyCase()) {
            request.setStatus("APPROVED");
            request.setReviewedBy("System (Emergency)");
            NurseAdmissionRequest savedRequest = nurseAdmissionRequestRepository.save(request);

            // Create actual Inpatient record immediately
            Inpatient inpatient = new Inpatient();
            inpatient.setPatientId(request.getPatientId());
            inpatient.setPatientName(request.getPatientName());
            inpatient.setDiagnosis(request.getAdmissionReason() + " (EMERGENCY)");
            inpatient.setWard(request.getWard());
            inpatient.setRoom(request.getBed()); // Using room field to store bed
            inpatient.setAdmissionDate(java.time.LocalDate.now().toString());
            inpatientRepository.save(inpatient);

            // Update Bed status
            updateBedStatusOnAdmission(request.getWard(), request.getBed(), request.getPatientName());

            return ResponseEntity.status(HttpStatus.CREATED).body(savedRequest);
        }

        request.setStatus("PENDING");
        return ResponseEntity.status(HttpStatus.CREATED).body(nurseAdmissionRequestRepository.save(request));
    }

    // Helper to update bed status
    private void updateBedStatusOnAdmission(String ward, String bedNumber, String patientName) {
        List<Bed> beds = bedRepository.findAll();
        for (Bed b : beds) {
            if (ward.equals(b.getWardUnit()) && bedNumber.equals(String.valueOf(b.getBedNumber()))) {
                b.setStatus("Occupied");
                b.setPatientName(patientName);
                bedRepository.save(b);
                break;
            }
        }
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

                        // Update Bed status
                        updateBedStatusOnAdmission(req.getWard(), req.getBed(), req.getPatientName());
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
    //  MEDICATION ADMINISTRATION RECORD (MAR)
    // ═══════════════════════════════════════════
    @GetMapping("/mar/patient/{patientId}")
    public ResponseEntity<List<com.hms.Backend.nurse.dto.NurseMedicationAdministrationDto>> getMedicationsByPatient(
            @PathVariable String patientId) {
        return ResponseEntity.ok(nurseMedicationAdministrationService.getMedicationsByPatient(patientId));
    }

    @GetMapping("/mar/nurse/{nurseId}")
    public ResponseEntity<List<com.hms.Backend.nurse.dto.NurseMedicationAdministrationDto>> getMedicationsByNurse(
            @PathVariable Integer nurseId) {
        return ResponseEntity.ok(nurseMedicationAdministrationService.getMedicationsByNurse(nurseId));
    }

    @PostMapping("/mar/record")
    public ResponseEntity<com.hms.Backend.nurse.dto.NurseMedicationAdministrationDto> recordMedication(
            @RequestBody com.hms.Backend.nurse.dto.NurseMedicationAdministrationDto dto) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(nurseMedicationAdministrationService.recordMedicationAdministration(dto));
    }

    @PutMapping("/mar/{medAdminId}/hold")
    public ResponseEntity<com.hms.Backend.nurse.dto.NurseMedicationAdministrationDto> holdMedication(
            @PathVariable Integer medAdminId, @RequestParam String reason) {
        return ResponseEntity.ok(nurseMedicationAdministrationService.holdMedication(medAdminId, reason));
    }

    @PutMapping("/mar/{medAdminId}/refuse")
    public ResponseEntity<com.hms.Backend.nurse.dto.NurseMedicationAdministrationDto> refuseMedication(
            @PathVariable Integer medAdminId, @RequestParam String reason) {
        return ResponseEntity.ok(nurseMedicationAdministrationService.refuseMedication(medAdminId, reason));
    }

    @PutMapping("/mar/{medAdminId}/side-effects")
    public ResponseEntity<com.hms.Backend.nurse.dto.NurseMedicationAdministrationDto> updateSideEffects(
            @PathVariable Integer medAdminId, @RequestParam String sideEffects) {
        return ResponseEntity.ok(nurseMedicationAdministrationService.updateSideEffects(medAdminId, sideEffects));
    }

    @GetMapping("/mar/history/{patientId}/{medicationId}")
    public ResponseEntity<List<com.hms.Backend.nurse.dto.NurseMedicationAdministrationDto>> getMedicationHistory(
            @PathVariable String patientId, @PathVariable Integer medicationId) {
        return ResponseEntity.ok(nurseMedicationAdministrationService.getMedicationHistory(patientId, medicationId));
    }

    // ═══════════════════════════════════════════
    //  LAB INTEGRATION
    // ═══════════════════════════════════════════
    @PostMapping("/lab/request")
    public ResponseEntity<com.hms.Backend.nurse.dto.NurseLabRequestDto> requestLabTest(
            @RequestBody com.hms.Backend.nurse.dto.NurseLabRequestDto dto) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(nurseLabIntegrationService.requestLabTest(dto));
    }

    @GetMapping("/lab/requests/patient/{patientId}")
    public ResponseEntity<List<com.hms.Backend.nurse.dto.NurseLabRequestDto>> getLabRequestsByPatient(
            @PathVariable String patientId) {
        return ResponseEntity.ok(nurseLabIntegrationService.getLabRequestsByPatient(patientId));
    }

    @GetMapping("/lab/requests/pending")
    public ResponseEntity<List<com.hms.Backend.nurse.dto.NurseLabRequestDto>> getPendingLabRequests() {
        return ResponseEntity.ok(nurseLabIntegrationService.getPendingLabRequests());
    }

    @GetMapping("/lab/requests/pending/{patientId}")
    public ResponseEntity<List<com.hms.Backend.nurse.dto.NurseLabRequestDto>> getPendingLabRequestsByPatient(
            @PathVariable String patientId) {
        return ResponseEntity.ok(nurseLabIntegrationService.getPendingLabRequestsByPatient(patientId));
    }

    @GetMapping("/lab/requests/urgent")
    public ResponseEntity<List<com.hms.Backend.nurse.dto.NurseLabRequestDto>> getUrgentLabRequests() {
        return ResponseEntity.ok(nurseLabIntegrationService.getUrgentLabRequests());
    }

    @DeleteMapping("/lab/requests/{labRequestId}")
    public ResponseEntity<com.hms.Backend.nurse.dto.NurseLabRequestDto> cancelLabRequest(
            @PathVariable Integer labRequestId) {
        return ResponseEntity.ok(nurseLabIntegrationService.cancelLabRequest(labRequestId));
    }

    @GetMapping("/lab/results/patient/{patientId}")
    public ResponseEntity<List<com.hms.Backend.nurse.dto.NurseLabResultDto>> getLabResultsByPatient(
            @PathVariable String patientId) {
        return ResponseEntity.ok(nurseLabIntegrationService.getLabResultsByPatient(patientId));
    }

    @GetMapping("/lab/results/abnormal/{patientId}")
    public ResponseEntity<List<com.hms.Backend.nurse.dto.NurseLabResultDto>> getAbnormalLabResults(
            @PathVariable String patientId) {
        return ResponseEntity.ok(nurseLabIntegrationService.getAbnormalLabResults(patientId));
    }

    @GetMapping("/lab/results/critical/{patientId}")
    public ResponseEntity<List<com.hms.Backend.nurse.dto.NurseLabResultDto>> getCriticalLabResults(
            @PathVariable String patientId) {
        return ResponseEntity.ok(nurseLabIntegrationService.getCriticalLabResults(patientId));
    }

    @GetMapping("/lab/results/request/{labRequestId}")
    public ResponseEntity<List<com.hms.Backend.nurse.dto.NurseLabResultDto>> getLabResultsByRequest(
            @PathVariable Integer labRequestId) {
        return ResponseEntity.ok(nurseLabIntegrationService.getLabResultsByRequest(labRequestId));
    }

    @GetMapping("/lab/history/{patientId}/{testName}")
    public ResponseEntity<List<com.hms.Backend.nurse.dto.NurseLabResultDto>> getTestHistory(
            @PathVariable String patientId, @PathVariable String testName) {
        return ResponseEntity.ok(nurseLabIntegrationService.getTestHistory(patientId, testName));
    }

    // ═══════════════════════════════════════════
    //  DOCTOR-NURSE COORDINATION
    // ═══════════════════════════════════════════
    @PostMapping("/coordination/message")
    public ResponseEntity<com.hms.Backend.nurse.dto.NurseDoctorMessageDto> sendMessage(
            @RequestBody com.hms.Backend.nurse.dto.NurseDoctorMessageDto dto) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(nurseDoctorCoordinationService.sendMessageFromNurse(dto));
    }

    @GetMapping("/coordination/messages/patient/{patientId}")
    public ResponseEntity<List<com.hms.Backend.nurse.dto.NurseDoctorMessageDto>> getPatientConversation(
            @PathVariable String patientId) {
        return ResponseEntity.ok(nurseDoctorCoordinationService.getPatientConversation(patientId));
    }

    @GetMapping("/coordination/messages/unread/{recipientId}")
    public ResponseEntity<List<com.hms.Backend.nurse.dto.NurseDoctorMessageDto>> getUnreadMessages(
            @PathVariable Integer recipientId) {
        return ResponseEntity.ok(nurseDoctorCoordinationService.getUnreadMessages(recipientId));
    }

    @PutMapping("/coordination/messages/{messageId}/read")
    public ResponseEntity<com.hms.Backend.nurse.dto.NurseDoctorMessageDto> markMessageAsRead(
            @PathVariable Integer messageId) {
        return ResponseEntity.ok(nurseDoctorCoordinationService.markMessageAsRead(messageId));
    }

    @GetMapping("/coordination/messages/urgent/{nurseId}")
    public ResponseEntity<List<com.hms.Backend.nurse.dto.NurseDoctorMessageDto>> getUrgentMessages(
            @PathVariable Integer nurseId) {
        return ResponseEntity.ok(nurseDoctorCoordinationService.getUrgentMessages(nurseId));
    }

    @PostMapping("/coordination/transfer-approval")
    public ResponseEntity<com.hms.Backend.nurse.dto.NurseTransferApprovalDto> requestTransferApproval(
            @RequestBody com.hms.Backend.nurse.dto.NurseTransferApprovalDto dto) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(nurseDoctorCoordinationService.requestTransferApproval(dto));
    }

    @GetMapping("/coordination/transfers/pending/{doctorId}")
    public ResponseEntity<List<com.hms.Backend.nurse.dto.NurseTransferApprovalDto>> getPendingTransfersForDoctor(
            @PathVariable Integer doctorId) {
        return ResponseEntity.ok(nurseDoctorCoordinationService.getPendingTransfersForDoctor(doctorId));
    }

    @PutMapping("/coordination/transfers/{transferApprovalId}/approve")
    public ResponseEntity<com.hms.Backend.nurse.dto.NurseTransferApprovalDto> approveTransfer(
            @PathVariable Integer transferApprovalId, @RequestParam String comments) {
        return ResponseEntity.ok(nurseDoctorCoordinationService.approveTransfer(transferApprovalId, comments));
    }

    @PutMapping("/coordination/transfers/{transferApprovalId}/reject")
    public ResponseEntity<com.hms.Backend.nurse.dto.NurseTransferApprovalDto> rejectTransfer(
            @PathVariable Integer transferApprovalId, 
            @RequestParam String reason, 
            @RequestParam String comments) {
        return ResponseEntity.ok(nurseDoctorCoordinationService.rejectTransfer(transferApprovalId, reason, comments));
    }

    @PutMapping("/coordination/transfers/{transferApprovalId}/complete")
    public ResponseEntity<com.hms.Backend.nurse.dto.NurseTransferApprovalDto> completeTransfer(
            @PathVariable Integer transferApprovalId) {
        return ResponseEntity.ok(nurseDoctorCoordinationService.completeTransfer(transferApprovalId));
    }

    @GetMapping("/coordination/transfers/history/{patientId}")
    public ResponseEntity<List<com.hms.Backend.nurse.dto.NurseTransferApprovalDto>> getTransferHistoryForPatient(
            @PathVariable String patientId) {
        return ResponseEntity.ok(nurseDoctorCoordinationService.getTransferHistoryForPatient(patientId));
    }

    @GetMapping("/coordination/transfers/nurse/{nurseId}")
    public ResponseEntity<List<com.hms.Backend.nurse.dto.NurseTransferApprovalDto>> getTransferHistoryForNurse(
            @PathVariable Integer nurseId) {
        return ResponseEntity.ok(nurseDoctorCoordinationService.getTransferHistoryForNurse(nurseId));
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

    // ═══════════════════════════════════════════
    //  INPATIENT VISITS & SERVICES
    // ═══════════════════════════════════════════

    // --- VISITS ---
    @GetMapping("/inpatient/visits/patient/{patientId}")
    public ResponseEntity<List<NurseInpatientVisit>> getVisitsByPatient(@PathVariable String patientId) {
        return ResponseEntity.ok(nurseInpatientVisitService.getVisitsByPatientId(patientId));
    }

    @GetMapping("/inpatient/visits/nurse/{nurseId}")
    public ResponseEntity<List<NurseInpatientVisit>> getVisitsByNurse(@PathVariable String nurseId) {
        return ResponseEntity.ok(nurseInpatientVisitService.getVisitsByNurseId(nurseId));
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

    // --- EXTRA SERVICES ---
    @GetMapping("/inpatient/services/patient/{patientId}")
    public ResponseEntity<List<NurseExtraService>> getServicesByPatient(@PathVariable String patientId) {
        return ResponseEntity.ok(nurseExtraServiceService.getServicesByPatientId(patientId));
    }

    @GetMapping("/inpatient/services/nurse/{nurseId}")
    public ResponseEntity<List<NurseExtraService>> getServicesByNurse(@PathVariable String nurseId) {
        return ResponseEntity.ok(nurseExtraServiceService.getServicesByNurseId(nurseId));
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

    // --- SERVICE TYPES (from admin pricing) ---
    @GetMapping("/inpatient/service-types")
    public ResponseEntity<List<AdminServiceNursePricing>> getServiceTypes() {
        List<AdminServiceNursePricing> nursingServices =
            adminServiceNursePricingRepository.findBySectionSectionKeyIgnoreCaseOrderByDisplayOrderAscIdAsc("nursing_services");
        return ResponseEntity.ok(nursingServices);
    }

    // --- BILLING ---
    @GetMapping("/inpatient/billing/{patientId}")
    public ResponseEntity<Map<String, Object>> getBillingBreakdown(@PathVariable String patientId) {
        return ResponseEntity.ok(nurseInpatientBillingService.getBillingBreakdown(patientId));
    }
}
