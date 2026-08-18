package com.hms.Backend.nurse.controller;

import com.hms.Backend.admin.model.AdminServiceNursePricing;
import com.hms.Backend.admin.repository.AdminServiceNursePricingRepository;
import com.hms.Backend.nurse.dto.NursePatientResponseDto;
import com.hms.Backend.nurse.dto.NurseServiceChargeRequest;
import com.hms.Backend.nurse.model.NurseExtraService;
import com.hms.Backend.nurse.service.NurseContextService;
import com.hms.Backend.nurse.dto.NurseContextDto;
import com.hms.Backend.nurse.service.NurseExtraServiceService;
import com.hms.Backend.nurse.service.NursePatientService;
import com.hms.Backend.doctor.model.DressingRequest;
import com.hms.Backend.doctor.repository.DressingRequestRepository;
import com.hms.Backend.receptionist.model.NurseServicePayment;
import com.hms.Backend.receptionist.model.NurseServicePaymentItem;
import com.hms.Backend.receptionist.service.NurseServicePaymentService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import jakarta.validation.Valid;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/nurse/service-charges")
@CrossOrigin("*")
public class NurseServiceChargeController {

    @Autowired
    private NurseExtraServiceService nurseExtraServiceService;

    @Autowired
    private NurseContextService nurseContextService;

    @Autowired
    private NursePatientService nursePatientService;

    @Autowired
    private AdminServiceNursePricingRepository pricingRepository;

    @Autowired
    private NurseServicePaymentService nurseServicePaymentService;

    @Autowired
    private DressingRequestRepository dressingRequestRepository;

    @GetMapping("/services")
    public ResponseEntity<List<AdminServiceNursePricing>> getServices(@RequestParam(required = false) String patientType) {
        List<AdminServiceNursePricing> allServices = pricingRepository.findAllByOrderBySectionSectionTitleAscDisplayOrderAscIdAsc();
        
        List<AdminServiceNursePricing> activeServices = allServices.stream()
            .filter(s -> "Active".equalsIgnoreCase(s.getStatus()))
            .collect(Collectors.toList());
            
        return ResponseEntity.ok(activeServices);
    }

    @GetMapping("/my")
    public ResponseEntity<List<NurseExtraService>> getMyServiceCharges() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Unauthorized");
        }
        String username = auth.getName();
        return ResponseEntity.ok(nurseExtraServiceService.getServicesByNurseId(username));
    }

    @GetMapping("/patients")
    public ResponseEntity<List<NursePatientResponseDto>> getScopedPatients() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Unauthorized");
        }
        String username = auth.getName();
        NurseContextDto context = nurseContextService.getContextForNurse(username);
        return ResponseEntity.ok(nursePatientService.getServiceChargePatientsForNurse(username, context));
    }

    @GetMapping("/history/{patientId}")
    public ResponseEntity<List<NurseExtraService>> getPatientServiceHistory(@PathVariable String patientId) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Unauthorized");
        }
        String username = auth.getName();
        NurseContextDto context = nurseContextService.getContextForNurse(username);
        
        // Scope Check
        boolean isAllowed = nursePatientService.validateServiceChargePatientScope(patientId, "INPATIENT", username, context) ||
                            nursePatientService.validateServiceChargePatientScope(patientId, "OUTPATIENT", username, context);
                            
        if (!isAllowed) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Patient is not within your allowed scope to view history.");
        }
        
        return ResponseEntity.ok(nurseExtraServiceService.getServicesByPatientId(patientId));
    }

    @PostMapping
    public ResponseEntity<NurseExtraService> createServiceCharge(@Valid @RequestBody NurseServiceChargeRequest request) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Unauthorized");
        }
        String username = auth.getName();
        nurseContextService.requireActiveDuty(username);

        NurseContextDto context = nurseContextService.getContextForNurse(username);

        if ("HEAD_NURSE".equalsIgnoreCase(context.getAssignmentType())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "HEAD_NURSE is not allowed to create service charges.");
        }
        
        if (request.getPatientType() == null || (!"INPATIENT".equalsIgnoreCase(request.getPatientType()) && !"OUTPATIENT".equalsIgnoreCase(request.getPatientType()))) {
             throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid patientType. Must be INPATIENT or OUTPATIENT.");
        }

        boolean patientAllowed = nursePatientService.validateServiceChargePatientScope(request.getPatientId(), request.getPatientType(), username, context);

        if (!patientAllowed) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Patient is not within your allowed scope.");
        }
        
        if (request.getDressingRequestId() != null) {
            DressingRequest dressingRequest = dressingRequestRepository.findById(request.getDressingRequestId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Dressing request not found."));
            
            if (!"Accepted".equalsIgnoreCase(dressingRequest.getStatus())) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Dressing request is not in Accepted state.");
            }
            if (!dressingRequest.getPatientId().equals(request.getPatientId())) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Patient ID mismatch for the dressing request.");
            }
            boolean roomMatch = false;
            if (context.getAssignedWardId() != null && dressingRequest.getDressingRoomId() != null) {
                roomMatch = context.getAssignedWardId().equals(dressingRequest.getDressingRoomId());
            } else if (context.getAssignedWardCode() != null) {
                String roomName = dressingRequest.getDressingRoomName();
                String roomNum = dressingRequest.getDressingRoomNumber() != null ? String.valueOf(dressingRequest.getDressingRoomNumber()) : null;
                if (context.getAssignedWardCode().equalsIgnoreCase(roomName) ||
                    context.getAssignedWardCode().equalsIgnoreCase("Room " + roomNum) ||
                    context.getAssignedWardCode().equalsIgnoreCase("Dressing Room " + roomNum) ||
                    context.getAssignedWardCode().equalsIgnoreCase(roomNum)) {
                    roomMatch = true;
                }
            }
            if (!roomMatch) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Room mismatch for the dressing request.");
            }
        }

        // Get patient name for saving
        String patientName = "Unknown";
        List<NursePatientResponseDto> scopedPatients = nursePatientService.getServiceChargePatientsForNurse(username, context);
        for(NursePatientResponseDto p : scopedPatients) {
            if (p.getPatientId().equals(request.getPatientId())) {
                patientName = p.getPatientName();
                break;
            }
        }

        Long pricingId;
        try {
            pricingId = Long.parseLong(request.getServiceId());
        } catch(Exception e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid serviceId format.");
        }

        AdminServiceNursePricing pricing = pricingRepository.findById(pricingId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Service not found."));

        if (!"Active".equalsIgnoreCase(pricing.getStatus())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Service is not active.");
        }

        boolean isOutpatient = "OUTPATIENT".equalsIgnoreCase(request.getPatientType()) 
            || "DRESSING_NURSE".equalsIgnoreCase(context.getAssignmentType()) 
            || "OUTPATIENT_NURSE".equalsIgnoreCase(context.getAssignmentType()) 
            || "OUTPATIENT_ASSISTANT_NURSE".equalsIgnoreCase(context.getAssignmentType());

        NurseExtraService charge = new NurseExtraService();
        charge.setPatientId(request.getPatientId());
        charge.setPatientName(patientName);
        charge.setPatientType(isOutpatient ? "OUTPATIENT" : request.getPatientType().toUpperCase());
        charge.setNurseId(username);
        charge.setNurseName(context.getNurseName());
        charge.setServiceType(pricing.getItemName()); 
        charge.setDetails(request.getNotes());
        charge.setQuantity(request.getQuantity());
        charge.setUnitPrice(pricing.getCharge());
        charge.setStatus("PENDING_BILLING");
        charge.setDressingRequestId(request.getDressingRequestId());

        NurseExtraService savedCharge = nurseExtraServiceService.saveService(charge);

        // If OUTPATIENT or dressing nurse, create a NurseServicePayment record for receptionist billing
        if (isOutpatient) {
            try {
                NurseServicePayment payment = new NurseServicePayment();
                payment.setPatientName(patientName);
                payment.setPatientCode(request.getPatientId());
                payment.setNurseName(context.getNurseName() != null ? context.getNurseName() : username);
                payment.setServiceType(pricing.getItemName() + (request.getQuantity() > 1 ? " (x" + request.getQuantity() + ")" : ""));
                payment.setDate(LocalDate.now());
                
                double total = pricing.getCharge() != null ? pricing.getCharge().doubleValue() * request.getQuantity() : 0.0;
                payment.setAmount(total);
                payment.setMethod("-");
                payment.setStatus("Pending");

                NurseServicePaymentItem item = new NurseServicePaymentItem(
                    pricing.getItemName(),
                    request.getQuantity(),
                    pricing.getCharge() != null ? pricing.getCharge().doubleValue() : 0.0,
                    total,
                    request.getNotes()
                );
                payment.getItems().add(item);

                nurseServicePaymentService.createPayment(payment);
            } catch (Exception e) {
                System.err.println("Failed to create receptionist nurse service payment: " + e.getMessage());
            }
        }

        return ResponseEntity.status(HttpStatus.CREATED).body(savedCharge);
    }

    @PostMapping("/batch")
    public ResponseEntity<List<NurseExtraService>> createBatchServiceCharges(@Valid @RequestBody List<NurseServiceChargeRequest> requests) {
        if (requests == null || requests.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "No items in batch.");
        }

        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Unauthorized");
        }
        String username = auth.getName();
        nurseContextService.requireActiveDuty(username);
        NurseContextDto context = nurseContextService.getContextForNurse(username);

        if ("HEAD_NURSE".equalsIgnoreCase(context.getAssignmentType())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "HEAD_NURSE is not allowed to create service charges.");
        }

        List<NursePatientResponseDto> scopedPatients = nursePatientService.getServiceChargePatientsForNurse(username, context);
        List<NurseExtraService> savedCharges = new ArrayList<>();

        String firstPatientType = requests.get(0).getPatientType();
        String patientId = requests.get(0).getPatientId();
        String patientName = "Unknown";
        for (NursePatientResponseDto p : scopedPatients) {
            if (p.getPatientId().equals(patientId)) {
                patientName = p.getPatientName();
                break;
            }
        }

        boolean isOutpatient = "OUTPATIENT".equalsIgnoreCase(firstPatientType) 
            || "DRESSING_NURSE".equalsIgnoreCase(context.getAssignmentType()) 
            || "OUTPATIENT_NURSE".equalsIgnoreCase(context.getAssignmentType()) 
            || "OUTPATIENT_ASSISTANT_NURSE".equalsIgnoreCase(context.getAssignmentType());

        Long batchDressingRequestId = requests.get(0).getDressingRequestId();
        if (batchDressingRequestId != null) {
            DressingRequest dressingRequest = dressingRequestRepository.findById(batchDressingRequestId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Dressing request not found."));
            
            if (!"Accepted".equalsIgnoreCase(dressingRequest.getStatus())) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Dressing request is not in Accepted state.");
            }
            if (!dressingRequest.getPatientId().equals(patientId)) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Patient ID mismatch for the dressing request.");
            }
            boolean roomMatch = false;
            if (context.getAssignedWardId() != null && dressingRequest.getDressingRoomId() != null) {
                roomMatch = context.getAssignedWardId().equals(dressingRequest.getDressingRoomId());
            } else if (context.getAssignedWardCode() != null) {
                String roomName = dressingRequest.getDressingRoomName();
                String roomNum = dressingRequest.getDressingRoomNumber() != null ? String.valueOf(dressingRequest.getDressingRoomNumber()) : null;
                if (context.getAssignedWardCode().equalsIgnoreCase(roomName) ||
                    context.getAssignedWardCode().equalsIgnoreCase("Room " + roomNum) ||
                    context.getAssignedWardCode().equalsIgnoreCase("Dressing Room " + roomNum) ||
                    context.getAssignedWardCode().equalsIgnoreCase(roomNum)) {
                    roomMatch = true;
                }
            }
            if (!roomMatch) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Room mismatch for the dressing request.");
            }
        }

        List<NurseServicePaymentItem> paymentItems = new ArrayList<>();
        double totalAmount = 0.0;
        List<String> serviceTypeSummaries = new ArrayList<>();

        for (NurseServiceChargeRequest request : requests) {
            Long pricingId;
            try {
                pricingId = Long.parseLong(request.getServiceId());
            } catch(Exception e) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid serviceId format: " + request.getServiceId());
            }

            AdminServiceNursePricing pricing = pricingRepository.findById(pricingId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Service not found with id: " + pricingId));

            NurseExtraService charge = new NurseExtraService();
            charge.setPatientId(request.getPatientId());
            charge.setPatientName(patientName);
            charge.setPatientType(isOutpatient ? "OUTPATIENT" : request.getPatientType().toUpperCase());
            charge.setNurseId(username);
            charge.setNurseName(context.getNurseName());
            charge.setServiceType(pricing.getItemName()); 
            charge.setDetails(request.getNotes());
            charge.setQuantity(request.getQuantity());
            charge.setUnitPrice(pricing.getCharge());
            charge.setStatus("PENDING_BILLING");
            charge.setDressingRequestId(request.getDressingRequestId());

            NurseExtraService saved = nurseExtraServiceService.saveService(charge);
            savedCharges.add(saved);

            double itemTotal = pricing.getCharge() != null ? pricing.getCharge().doubleValue() * request.getQuantity() : 0.0;
            totalAmount += itemTotal;
            serviceTypeSummaries.add(pricing.getItemName() + (request.getQuantity() > 1 ? " (" + request.getQuantity() + ")" : ""));

            paymentItems.add(new NurseServicePaymentItem(
                pricing.getItemName(),
                request.getQuantity(),
                pricing.getCharge() != null ? pricing.getCharge().doubleValue() : 0.0,
                itemTotal,
                request.getNotes()
            ));
        }

        // If OUTPATIENT or dressing nurse, create a single bundled NurseServicePayment with all items
        if (isOutpatient) {
            try {
                NurseServicePayment payment = new NurseServicePayment();
                payment.setPatientName(patientName);
                payment.setPatientCode(patientId);
                payment.setNurseName(context.getNurseName() != null ? context.getNurseName() : username);
                payment.setServiceType(String.join(", ", serviceTypeSummaries));
                payment.setDate(LocalDate.now());
                payment.setAmount(totalAmount);
                payment.setMethod("-");
                payment.setStatus("Pending");
                payment.setItems(paymentItems);

                nurseServicePaymentService.createPayment(payment);
            } catch (Exception e) {
                System.err.println("Failed to create receptionist nurse service payment for batch: " + e.getMessage());
            }
        }

        return ResponseEntity.status(HttpStatus.CREATED).body(savedCharges);
    }
}
