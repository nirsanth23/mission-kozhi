package com.hms.Backend.nurse.controller;

import com.hms.Backend.admin.model.Ward;
import com.hms.Backend.admin.model.Nurse;
import com.hms.Backend.admin.repository.WardRepository;
import com.hms.Backend.admin.repository.NurseRepository;
import com.hms.Backend.nurse.dto.NurseContextDto;
import com.hms.Backend.nurse.dto.HeadNurseDashboardDto;
import com.hms.Backend.nurse.dto.WardInchargeCandidateDto;
import com.hms.Backend.nurse.dto.WardInchargeUpdateRequest;
import com.hms.Backend.nurse.service.HeadNurseService;
import com.hms.Backend.nurse.service.NurseContextService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;
import java.util.ArrayList;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

@RestController
@RequestMapping("/api/nurse/head-nurse")
public class HeadNurseController {

    private static final Logger logger = LoggerFactory.getLogger(HeadNurseController.class);

    @Autowired
    private WardRepository wardRepository;

    @Autowired
    private NurseRepository nurseRepository;

    @Autowired
    private NurseContextService nurseContextService;

    @Autowired
    private HeadNurseService headNurseService;

    private boolean isHeadNurse(Principal principal) {
        if (principal == null || principal.getName() == null || principal.getName().trim().isEmpty()) {
            throw new org.springframework.security.authentication.AuthenticationCredentialsNotFoundException("Unauthorized access");
        }
        NurseContextDto context = nurseContextService.getContextForNurse(principal.getName());
        return "HEAD_NURSE".equals(context.getAssignmentType());
    }

    @GetMapping("/dashboard")
    public ResponseEntity<HeadNurseDashboardDto> getDashboard(Principal principal, @RequestParam(required = false) String date) {
        try {
            if (!isHeadNurse(principal)) {
                return ResponseEntity.status(403).build();
            }
            LocalDate localDate = (date != null && !date.isEmpty()) ? LocalDate.parse(date) : LocalDate.now();
            return ResponseEntity.ok(headNurseService.getDashboardStats(localDate, principal.getName()));
        } catch (org.springframework.security.authentication.AuthenticationCredentialsNotFoundException e) {
            return ResponseEntity.status(401).build();
        } catch (Exception e) {
            logger.error("Failed to load Head Nurse dashboard", e);
            return ResponseEntity.badRequest().build();
        }
    }

    @GetMapping("/dashboard/staff")
    public ResponseEntity<List<HeadNurseDashboardDto.StaffDetail>> getDashboardStaff(Principal principal) {
        try {
            if (!isHeadNurse(principal)) return ResponseEntity.status(403).build();
            return ResponseEntity.ok(headNurseService.getStaffDetails());
        } catch (Exception e) {
            logger.error("Failed to load staff details", e);
            return ResponseEntity.badRequest().build();
        }
    }

    @GetMapping("/dashboard/on-duty")
    public ResponseEntity<List<HeadNurseDashboardDto.OnDutyDetail>> getDashboardOnDuty(Principal principal, @RequestParam(required = false) String date) {
        try {
            if (!isHeadNurse(principal)) return ResponseEntity.status(403).build();
            LocalDate localDate = (date != null && !date.isEmpty()) ? LocalDate.parse(date) : LocalDate.now();
            return ResponseEntity.ok(headNurseService.getOnDutyDetails(localDate));
        } catch (Exception e) {
            logger.error("Failed to load on-duty details", e);
            return ResponseEntity.badRequest().build();
        }
    }

    @GetMapping("/dashboard/unassigned")
    public ResponseEntity<List<HeadNurseDashboardDto.UnassignedDetail>> getDashboardUnassigned(Principal principal, @RequestParam(required = false) String date) {
        try {
            if (!isHeadNurse(principal)) return ResponseEntity.status(403).build();
            LocalDate localDate = (date != null && !date.isEmpty()) ? LocalDate.parse(date) : LocalDate.now();
            return ResponseEntity.ok(headNurseService.getUnassignedDetails(localDate));
        } catch (Exception e) {
            logger.error("Failed to load unassigned details", e);
            return ResponseEntity.badRequest().build();
        }
    }

    @GetMapping("/dashboard/wards-without-incharge")
    public ResponseEntity<List<HeadNurseDashboardDto.WardWithoutInchargeDetail>> getDashboardWardsWithoutIncharge(Principal principal, @RequestParam(required = false) String date) {
        try {
            if (!isHeadNurse(principal)) return ResponseEntity.status(403).build();
            LocalDate localDate = (date != null && !date.isEmpty()) ? LocalDate.parse(date) : LocalDate.now();
            return ResponseEntity.ok(headNurseService.getWardsWithoutInchargeDetails(localDate));
        } catch (Exception e) {
            logger.error("Failed to load wards without incharge details", e);
            return ResponseEntity.badRequest().build();
        }
    }

    @GetMapping("/my-shift")
    public ResponseEntity<NurseContextDto> getMyShift(Principal principal) {
        try {
            if (!isHeadNurse(principal)) {
                return ResponseEntity.status(403).build();
            }
            return ResponseEntity.ok(nurseContextService.getContextForNurse(principal.getName()));
        } catch (org.springframework.security.authentication.AuthenticationCredentialsNotFoundException e) {
            return ResponseEntity.status(401).build();
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }

    @GetMapping("/ward-incharge/shifts")
    public ResponseEntity<List<java.util.Map<String, Object>>> getShifts(@RequestParam String wardCode, @RequestParam String date, Principal principal) {
        try {
            if (!isHeadNurse(principal)) {
                return ResponseEntity.status(403).build();
            }
            return ResponseEntity.ok(headNurseService.getAvailableShifts(wardCode, LocalDate.parse(date)));
        } catch (org.springframework.security.authentication.AuthenticationCredentialsNotFoundException e) {
            return ResponseEntity.status(401).build();
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }

    @GetMapping("/ward-incharge/candidates")
    public ResponseEntity<List<WardInchargeCandidateDto>> getCandidates(@RequestParam String wardCode, @RequestParam String date, @RequestParam Long shiftId, Principal principal) {
        try {
            if (!isHeadNurse(principal)) {
                return ResponseEntity.status(403).build();
            }
            return ResponseEntity.ok(headNurseService.getWardInchargeCandidates(wardCode, LocalDate.parse(date), shiftId));
        } catch (org.springframework.security.authentication.AuthenticationCredentialsNotFoundException e) {
            return ResponseEntity.status(401).build();
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }

    @PutMapping("/ward-incharge")
    public ResponseEntity<?> updateWardIncharge(@RequestBody WardInchargeUpdateRequest request, Principal principal) {
        try {
            if (!isHeadNurse(principal)) {
                return ResponseEntity.status(403).build();
            }
            headNurseService.updateWardIncharge(request);
            return ResponseEntity.ok().build();
        } catch (org.springframework.security.authentication.AuthenticationCredentialsNotFoundException e) {
            return ResponseEntity.status(401).build();
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(java.util.Collections.singletonMap("message", e.getMessage()));
        }
    }

    @GetMapping("/wards")
    public ResponseEntity<List<Ward>> getAllWards(Principal principal) {
        try {
            if (!isHeadNurse(principal)) {
                return ResponseEntity.status(403).body(new ArrayList<>());
            }
            return ResponseEntity.ok(wardRepository.findByClinicalAreaTypeIgnoreCase("INPATIENT_WARD"));
        } catch (org.springframework.security.authentication.AuthenticationCredentialsNotFoundException e) {
            return ResponseEntity.status(401).build();
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }

    @GetMapping("/ward/{wardId}/nurses")
    public ResponseEntity<List<Nurse>> getNursesInWard(@PathVariable Long wardId, Principal principal) {
        try {
            if (!isHeadNurse(principal)) {
                return ResponseEntity.status(403).body(new ArrayList<>());
            }
            Optional<Ward> wardOpt = wardRepository.findById(wardId);
            if (wardOpt.isEmpty()) {
                return ResponseEntity.notFound().build();
            }
            
            Ward ward = wardOpt.get();
            List<Nurse> nurses = nurseRepository.findAll().stream()
                .filter(n -> ward.getWardCode().equals(n.getWardNumber()))
                .collect(Collectors.toList());
                
            return ResponseEntity.ok(nurses);
        } catch (org.springframework.security.authentication.AuthenticationCredentialsNotFoundException e) {
            return ResponseEntity.status(401).build();
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }

    @GetMapping("/dashboard/coverage-summary")
    @PreAuthorize("hasAnyRole('HEAD_NURSE','ADMIN')")
    public ResponseEntity<java.util.Map<String, Object>> getCoverageSummary() {
        try {
            return ResponseEntity.ok(headNurseService.getHospitalWideCoverageSummary());
        } catch (Exception e) {
            logger.error("Failed to load hospital-wide coverage summary", e);
            return ResponseEntity.badRequest().build();
        }
    }
}
