package com.hms.Backend.nurse.controller;

import com.hms.Backend.admin.model.Bed;
import com.hms.Backend.admin.repository.BedRepository;
import com.hms.Backend.nurse.dto.NurseContextDto;
import com.hms.Backend.nurse.dto.NursePatientResponseDto;
import com.hms.Backend.nurse.model.NurseDailyNote;
import com.hms.Backend.nurse.model.NurseVitals;
import com.hms.Backend.nurse.repository.NurseDailyNoteRepository;
import com.hms.Backend.nurse.repository.NurseVitalsRepository;
import com.hms.Backend.nurse.service.NurseContextService;
import com.hms.Backend.nurse.service.NursePatientService;
import com.hms.Backend.receptionist.model.Inpatient;
import com.hms.Backend.doctor.model.DoctorInpatient;
import com.hms.Backend.doctor.repository.DoctorInpatientRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.security.Principal;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/nurse/context")
public class NurseContextController {

    @Autowired
    private NurseContextService nurseContextService;

    @Autowired
    private NursePatientService nursePatientService;

    @Autowired
    private BedRepository bedRepository;

    @Autowired
    private NurseVitalsRepository nurseVitalsRepository;

    @Autowired
    private NurseDailyNoteRepository nurseDailyNoteRepository;

    @Autowired
    private DoctorInpatientRepository doctorInpatientRepository;

    private String getLoggedNurseId(Principal principal) {
        if (principal == null || principal.getName() == null || principal.getName().trim().isEmpty()) {
            throw new org.springframework.security.authentication.AuthenticationCredentialsNotFoundException("Unauthorized access: No valid user session found.");
        }
        return principal.getName();
    }

    @GetMapping("/me")
    public ResponseEntity<NurseContextDto> getMyContext(Principal principal) {
        try {
            String nurseId = getLoggedNurseId(principal);
            NurseContextDto context = nurseContextService.getContextForNurse(nurseId);
            return ResponseEntity.ok(context);
        } catch (org.springframework.security.authentication.AuthenticationCredentialsNotFoundException e) {
            return ResponseEntity.status(401).build();
        } catch (RuntimeException e) {
            if (e.getMessage().contains("not found")) {
                return ResponseEntity.status(401).build();
            }
            return ResponseEntity.badRequest().build();
        }
    }

    @GetMapping("/ward/patients")
    public ResponseEntity<List<NursePatientResponseDto>> getMyWardPatients(Principal principal) {
        try {
            String nurseId = getLoggedNurseId(principal);
            nurseContextService.requireActiveDuty(nurseId);
            NurseContextDto context = nurseContextService.getContextForNurse(nurseId);
            // If it's an outpatient or consultation nurse, they don't have ward inpatients, they have outpatients
            if ("OUTPATIENT_NURSE".equalsIgnoreCase(context.getAssignmentType()) || "CONSULTATION_NURSE".equalsIgnoreCase(context.getAssignmentType())) {
                return ResponseEntity.ok(nursePatientService.getOutpatientsForNurse(nurseId));
            }
            
            if (context.getAssignedWardCode() == null || context.getAssignedWardCode().isEmpty()) {
                return ResponseEntity.ok(new ArrayList<>());
            }
            
            // Fetch active inpatients in the assigned ward
            List<DoctorInpatient> activeInpatients = doctorInpatientRepository.findActiveByWard(context.getAssignedWardCode());

            
            // Map to NursePatientResponseDto
            List<NursePatientResponseDto> wardPatients = activeInpatients.stream()
                .map(inpatient -> {
                    NursePatientResponseDto dto = new NursePatientResponseDto();
                    dto.setId(inpatient.getId() != null ? String.valueOf(inpatient.getId()) : "");
                    dto.setPatientId(inpatient.getPatientId() != null ? inpatient.getPatientId() : "");
                    dto.setPatientName(inpatient.getPatientName());
                    dto.setRoom(inpatient.getWard());
                    dto.setBed(inpatient.getBed() != null ? inpatient.getBed() : null); // Fallback to null if not assigned
                    
                    List<NurseVitals> vitalsList = nurseVitalsRepository.findByPatientIdOrderByRecordedAtDesc(inpatient.getPatientId());
                    if (!vitalsList.isEmpty()) {
                        NurseVitals vitals = vitalsList.get(0);
                        dto.setStatus((vitals.getStatus() != null && !vitals.getStatus().isEmpty()) ? vitals.getStatus() : (inpatient.getStatus() != null ? inpatient.getStatus() : "Admitted"));
                        dto.setLastVitalsTime(vitals.getRecordedAt() != null ? vitals.getRecordedAt().toString() : null);
                    } else {
                        dto.setStatus(inpatient.getStatus() != null ? inpatient.getStatus() : "Admitted");
                    }
                    
                    dto.setDiagnosis(inpatient.getDiagnosis());
                    dto.setAdmissionDate(inpatient.getAdmissionDate());
                    dto.setAge(null);       // Out of scope for this mapping, or can be fetched if needed
                    dto.setGender(null);    // Out of scope for this mapping
                    return dto;
                })
                .collect(Collectors.toList());
            
            return ResponseEntity.ok(wardPatients);
        } catch (org.springframework.security.authentication.AuthenticationCredentialsNotFoundException e) {
            return ResponseEntity.status(401).build();
        } catch (RuntimeException e) {
            if (e.getMessage() != null && e.getMessage().contains("not found")) {
                return ResponseEntity.status(401).build();
            }
            e.printStackTrace();
            return ResponseEntity.badRequest().build();
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.badRequest().build();
        }
    }

    @GetMapping("/ward/rooms")
    public ResponseEntity<List<Bed>> getMyWardRooms(Principal principal) {
        try {
            String nurseId = getLoggedNurseId(principal);
            nurseContextService.requireActiveDuty(nurseId);
            NurseContextDto context = nurseContextService.getContextForNurse(nurseId);
            if (context.getAssignedWardCode() == null || context.getAssignedWardCode().isEmpty()) {
                return ResponseEntity.ok(new ArrayList<>());
            }
            
            List<Bed> beds = bedRepository.findByWardUnit(context.getAssignedWardCode());
            return ResponseEntity.ok(beds);
        } catch (org.springframework.security.authentication.AuthenticationCredentialsNotFoundException e) {
            return ResponseEntity.status(401).build();
        } catch (RuntimeException e) {
            if (e.getMessage() != null && e.getMessage().contains("not found")) {
                return ResponseEntity.status(401).build();
            }
            e.printStackTrace();
            return ResponseEntity.badRequest().build();
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.badRequest().build();
        }
    }

    @GetMapping("/ward/vitals")
    public ResponseEntity<List<NurseVitals>> getMyWardVitals(Principal principal) {
        try {
            String nurseId = getLoggedNurseId(principal);
            nurseContextService.requireActiveDuty(nurseId);
            NurseContextDto context = nurseContextService.getContextForNurse(nurseId);
            if (context.getAssignedWardCode() == null || context.getAssignedWardCode().isEmpty()) {
                return ResponseEntity.ok(new ArrayList<>());
            }
            // For now, return all vitals or filter based on patients in the ward.
            // Simplified safe read
            return ResponseEntity.ok(new ArrayList<>());
        } catch (org.springframework.security.authentication.AuthenticationCredentialsNotFoundException e) {
            return ResponseEntity.status(401).build();
        } catch (RuntimeException e) {
            if (e.getMessage() != null && e.getMessage().contains("not found")) {
                return ResponseEntity.status(401).build();
            }
            e.printStackTrace();
            return ResponseEntity.badRequest().build();
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.badRequest().build();
        }
    }

    @GetMapping("/ward/notes")
    public ResponseEntity<List<NurseDailyNote>> getMyWardNotes(Principal principal) {
        try {
            String nurseId = getLoggedNurseId(principal);
            nurseContextService.requireActiveDuty(nurseId);
            NurseContextDto context = nurseContextService.getContextForNurse(nurseId);
            if (context.getAssignedWardCode() == null || context.getAssignedWardCode().isEmpty()) {
                return ResponseEntity.ok(new ArrayList<>());
            }
            // Simplified safe read
            return ResponseEntity.ok(new ArrayList<>());
        } catch (org.springframework.security.authentication.AuthenticationCredentialsNotFoundException e) {
            return ResponseEntity.status(401).build();
        } catch (RuntimeException e) {
            if (e.getMessage() != null && e.getMessage().contains("not found")) {
                return ResponseEntity.status(401).build();
            }
            e.printStackTrace();
            return ResponseEntity.badRequest().build();
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.badRequest().build();
        }
    }
}
