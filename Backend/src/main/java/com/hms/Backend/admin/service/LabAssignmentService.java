package com.hms.Backend.admin.service;

import com.hms.Backend.admin.dto.LabAssignmentDto;
import com.hms.Backend.admin.model.LabAssignment;
import com.hms.Backend.admin.repository.LabAssignmentRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import java.time.LocalDate;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class LabAssignmentService {

    private final LabAssignmentRepository labAssignmentRepository;

    // ───── GET TODAY'S ASSIGNMENTS FOR STAFF ─────────────────────────
    public List<LabAssignmentDto> getTodayAssignments(String staffId) {
        List<LabAssignment> assignments = labAssignmentRepository
                .findByStaffIdAndAssignmentDate(staffId, LocalDate.now());
        return assignments.stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    // ───── GET ASSIGNMENTS BY DATE RANGE ─────────────────────────────
    public List<LabAssignmentDto> getAssignmentsByDateRange(String staffId, LocalDate startDate, LocalDate endDate) {
        List<LabAssignment> assignments = labAssignmentRepository
                .findActiveAssignmentsByDateRange(staffId, startDate, endDate);
        return assignments.stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    // ───── GET ALL ASSIGNMENTS BY DATE ───────────────────────────────
    public List<LabAssignmentDto> getAssignmentsByDate(LocalDate date) {
        List<LabAssignment> assignments = labAssignmentRepository
                .findActiveAssignmentsByDate(date);
        return assignments.stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    // ───── GET ASSIGNMENTS FOR LAB ───────────────────────────────────
    public List<LabAssignmentDto> getAssignmentsForLab(Long labId, LocalDate date) {
        List<LabAssignment> assignments = labAssignmentRepository
                .findByLabIdAndAssignmentDate(labId, date);
        return assignments.stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    // ───── CREATE ASSIGNMENT ─────────────────────────────────────────
    public LabAssignmentDto createAssignment(LabAssignmentDto dto) {
        LabAssignment assignment = new LabAssignment();
        assignment.setLabId(dto.getLabId());
        assignment.setLabName(dto.getLabName());
        assignment.setStaffType(dto.getStaffType());
        assignment.setStaffId(dto.getStaffId());
        assignment.setStaffName(dto.getStaffName());
        assignment.setAssignmentDate(dto.getAssignmentDate());
        assignment.setShiftId(dto.getShiftId());
        assignment.setShiftLabel(dto.getShiftLabel());
        assignment.setWorkRole(dto.getWorkRole());
        assignment.setStatus("Active");
        assignment.setRemarks(dto.getRemarks());
        assignment.setCreatedBy(dto.getCreatedBy());

        LabAssignment saved = labAssignmentRepository.save(assignment);
        return toDto(saved);
    }

    // ───── UPDATE ASSIGNMENT ────────────────────────────────────────
    public LabAssignmentDto updateAssignment(Long id, LabAssignmentDto dto) {
        LabAssignment assignment = labAssignmentRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Assignment not found"));

        assignment.setLabName(dto.getLabName());
        assignment.setWorkRole(dto.getWorkRole());
        assignment.setStatus(dto.getStatus());
        assignment.setRemarks(dto.getRemarks());

        LabAssignment updated = labAssignmentRepository.save(assignment);
        return toDto(updated);
    }

    // ───── DELETE ASSIGNMENT ────────────────────────────────────────
    public void deleteAssignment(Long id) {
        labAssignmentRepository.deleteById(id);
    }

    // ───── GET STAFF BY TYPE ─────────────────────────────────────────
    public List<LabAssignmentDto> getAssignmentsByStaffType(String staffType) {
        List<LabAssignment> assignments = labAssignmentRepository
                .findByStaffType(staffType);
        return assignments.stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    // ───── HELPER: CONVERT TO DTO ────────────────────────────────────
    private LabAssignmentDto toDto(LabAssignment assignment) {
        return new LabAssignmentDto(
                assignment.getId(),
                assignment.getLabId(),
                assignment.getLabName(),
                assignment.getStaffType(),
                assignment.getStaffId(),
                assignment.getStaffName(),
                assignment.getAssignmentDate(),
                assignment.getShiftId(),
                assignment.getShiftLabel(),
                assignment.getWorkRole(),
                assignment.getStatus(),
                assignment.getRemarks(),
                assignment.getCreatedBy()
        );
    }
}
