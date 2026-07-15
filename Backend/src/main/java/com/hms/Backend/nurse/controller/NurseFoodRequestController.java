package com.hms.Backend.nurse.controller;

import com.hms.Backend.nurse.model.NurseFoodRequest;
import com.hms.Backend.nurse.repository.NurseFoodRequestRepository;
import com.hms.Backend.nurse.service.NurseContextService;
import com.hms.Backend.nurse.dto.NurseContextDto;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;

@RestController
@RequestMapping("/api/nurse/food-requests")
public class NurseFoodRequestController {

    @Autowired
    private NurseFoodRequestRepository repository;

    @Autowired
    private NurseContextService nurseContextService;

    private boolean isAllowedRole(String role) {
        return "WARD_INCHARGE_NURSE".equals(role) || "ICU_INCHARGE_NURSE".equals(role);
    }

    @GetMapping("/my-scope")
    public ResponseEntity<?> getMyScopeRequests(@RequestParam String nurseId) {
        try {
            NurseContextDto context = nurseContextService.getContextForNurse(nurseId);
            if (!isAllowedRole(context.getAssignmentType())) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).body("Access denied for role: " + context.getAssignmentType());
            }

            String target = context.getAssignedWardCode(); // Ward or Unit Name
            if (target == null || target.isEmpty()) {
                return ResponseEntity.badRequest().body("No assigned ward or ICU unit found.");
            }

            List<NurseFoodRequest> requests = repository.findByWardOrUnitNameOrderByRequestDateDescRequestTimeDesc(target);
            return ResponseEntity.ok(requests);

        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(e.getMessage());
        }
    }

    @PostMapping
    public ResponseEntity<?> createFoodRequest(@RequestParam String nurseId, @RequestBody NurseFoodRequest payload) {
        try {
            NurseContextDto context = nurseContextService.getContextForNurse(nurseId);
            if (!isAllowedRole(context.getAssignmentType())) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).body("Access denied for role: " + context.getAssignmentType());
            }

            String target = context.getAssignedWardCode();
            if (target == null || target.isEmpty()) {
                return ResponseEntity.badRequest().body("No assigned ward or ICU unit found.");
            }

            NurseFoodRequest request = new NurseFoodRequest();
            request.setScopeType(context.getClinicalAreaType().contains("ICU") ? "ICU" : "WARD");
            request.setWardOrUnitId(context.getAssignedWardId());
            request.setWardOrUnitName(target);
            request.setRequestedByNurseId(nurseId);
            request.setRequestedByNurseName(context.getNurseName());
            request.setRequestedByRole(context.getAssignmentType());
            request.setMealType(payload.getMealType());
            request.setPatientCount(payload.getPatientCount());
            request.setSpecialInstructions(payload.getSpecialInstructions());
            request.setRequestDate(LocalDate.now());
            request.setRequestTime(LocalTime.now());
            request.setStatus("PENDING");

            return ResponseEntity.ok(repository.save(request));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(e.getMessage());
        }
    }

    @PatchMapping("/{id}/received")
    public ResponseEntity<?> markReceived(@PathVariable Long id, @RequestParam String nurseId) {
        try {
            NurseContextDto context = nurseContextService.getContextForNurse(nurseId);
            if (!isAllowedRole(context.getAssignmentType())) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).body("Access denied for role: " + context.getAssignmentType());
            }

            Optional<NurseFoodRequest> optRequest = repository.findById(id);
            if (optRequest.isEmpty()) {
                return ResponseEntity.notFound().build();
            }

            NurseFoodRequest request = optRequest.get();
            // Verify scope matches the current context
            if (!request.getWardOrUnitName().equals(context.getAssignedWardCode())) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).body("Cannot mark received for a different ward/unit.");
            }

            if ("RECEIVED".equals(request.getStatus())) {
                return ResponseEntity.badRequest().body("Already marked as received.");
            }

            request.setStatus("RECEIVED");
            request.setReceivedDate(LocalDate.now());
            request.setReceivedTime(LocalTime.now());
            request.setReceivedByNurseId(nurseId);

            return ResponseEntity.ok(repository.save(request));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(e.getMessage());
        }
    }
}
