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
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import jakarta.validation.Valid;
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

        NurseExtraService charge = new NurseExtraService();
        charge.setPatientId(request.getPatientId());
        charge.setPatientName(patientName);
        charge.setPatientType(request.getPatientType().toUpperCase());
        charge.setNurseId(username);
        charge.setNurseName(context.getNurseName());
        charge.setServiceType(pricing.getItemName()); 
        charge.setDetails(request.getNotes());
        charge.setQuantity(request.getQuantity());
        charge.setStatus("PENDING_BILLING");

        NurseExtraService savedCharge = nurseExtraServiceService.saveService(charge);

        return ResponseEntity.status(HttpStatus.CREATED).body(savedCharge);
    }
}
