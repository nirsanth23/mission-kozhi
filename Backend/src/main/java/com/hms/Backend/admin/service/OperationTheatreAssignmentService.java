package com.hms.Backend.admin.service;

import com.hms.Backend.admin.dto.OperationTheatreAssignmentDto;
import com.hms.Backend.admin.model.OperationTheatreAssignment;
import com.hms.Backend.admin.repository.OperationTheatreAssignmentRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import java.time.LocalDate;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class OperationTheatreAssignmentService {

    private final OperationTheatreAssignmentRepository operationTheatreAssignmentRepository;

    // ───── GET TODAY'S ASSIGNMENTS FOR STAFF ─────────────────────────
    public List<OperationTheatreAssignmentDto> getTodayAssignments(String staffId) {
        List<OperationTheatreAssignment> assignments = operationTheatreAssignmentRepository
                .findByStaffIdAndAssignmentDate(staffId, LocalDate.now());
        return assignments.stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    // ───── GET ASSIGNMENTS BY DATE RANGE ─────────────────────────────
    public List<OperationTheatreAssignmentDto> getAssignmentsByDateRange(String staffId, LocalDate startDate, LocalDate endDate) {
        List<OperationTheatreAssignment> assignments = operationTheatreAssignmentRepository
                .findActiveAssignmentsByDateRange(staffId, startDate, endDate);
        return assignments.stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    // ───── GET ALL ASSIGNMENTS BY DATE ───────────────────────────────
    public List<OperationTheatreAssignmentDto> getAssignmentsByDate(LocalDate date) {
        List<OperationTheatreAssignment> assignments = operationTheatreAssignmentRepository
                .findActiveAssignmentsByDate(date);
        return assignments.stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    // ───── GET ASSIGNMENTS FOR OT ────────────────────────────────────
    public List<OperationTheatreAssignmentDto> getAssignmentsForOT(Long otId, LocalDate date) {
        List<OperationTheatreAssignment> assignments = operationTheatreAssignmentRepository
                .findByOtIdAndAssignmentDate(otId, date);
        return assignments.stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    // ───── CREATE ASSIGNMENT ─────────────────────────────────────────
    public OperationTheatreAssignmentDto createAssignment(OperationTheatreAssignmentDto dto) {
        OperationTheatreAssignment assignment = new OperationTheatreAssignment();
        assignment.setOtId(dto.getOtId());
        assignment.setOtName(dto.getOtName());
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

        OperationTheatreAssignment saved = operationTheatreAssignmentRepository.save(assignment);
        return toDto(saved);
    }

    // ───── UPDATE ASSIGNMENT ────────────────────────────────────────
    public OperationTheatreAssignmentDto updateAssignment(Long id, OperationTheatreAssignmentDto dto) {
        OperationTheatreAssignment assignment = operationTheatreAssignmentRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Assignment not found"));

        assignment.setOtName(dto.getOtName());
        assignment.setWorkRole(dto.getWorkRole());
        assignment.setStatus(dto.getStatus());
        assignment.setRemarks(dto.getRemarks());

        OperationTheatreAssignment updated = operationTheatreAssignmentRepository.save(assignment);
        return toDto(updated);
    }

    // ───── DELETE ASSIGNMENT ────────────────────────────────────────
    public void deleteAssignment(Long id) {
        operationTheatreAssignmentRepository.deleteById(id);
    }

    // ───── GET STAFF BY TYPE ─────────────────────────────────────────
    public List<OperationTheatreAssignmentDto> getAssignmentsByStaffType(String staffType) {
        List<OperationTheatreAssignment> assignments = operationTheatreAssignmentRepository
                .findByStaffType(staffType);
        return assignments.stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    // ───── HELPER: CONVERT TO DTO ────────────────────────────────────
    private OperationTheatreAssignmentDto toDto(OperationTheatreAssignment assignment) {
        return new OperationTheatreAssignmentDto(
                assignment.getId(),
                assignment.getOtId(),
                assignment.getOtName(),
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
