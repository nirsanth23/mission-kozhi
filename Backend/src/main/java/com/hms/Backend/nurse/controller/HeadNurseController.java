package com.hms.Backend.nurse.controller;

import com.hms.Backend.admin.model.Ward;
import com.hms.Backend.admin.model.Nurse;
import com.hms.Backend.admin.repository.WardRepository;
import com.hms.Backend.admin.repository.NurseRepository;
import com.hms.Backend.nurse.dto.NurseContextDto;
import com.hms.Backend.nurse.service.NurseContextService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.security.Principal;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;
import java.util.ArrayList;

@RestController
@RequestMapping("/api/nurse/head-nurse")
public class HeadNurseController {

    @Autowired
    private WardRepository wardRepository;

    @Autowired
    private NurseRepository nurseRepository;

    @Autowired
    private NurseContextService nurseContextService;

    private boolean isHeadNurse(Principal principal) {
        if (principal == null || principal.getName() == null || principal.getName().trim().isEmpty()) {
            throw new org.springframework.security.authentication.AuthenticationCredentialsNotFoundException("Unauthorized access");
        }
        NurseContextDto context = nurseContextService.getContextForNurse(principal.getName());
        return "HEAD_NURSE".equals(context.getAssignmentType());
    }

    @GetMapping("/wards")
    public ResponseEntity<List<Ward>> getAllWards(Principal principal) {
        try {
            if (!isHeadNurse(principal)) {
                return ResponseEntity.status(403).body(new ArrayList<>());
            }
            return ResponseEntity.ok(wardRepository.findAll());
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
}
