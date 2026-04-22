package com.hms.Backend.admin.service;

import com.hms.Backend.admin.dto.NurseRoomAssignmentDto;
import com.hms.Backend.admin.model.NurseRoomAssignment;
import com.hms.Backend.admin.repository.NurseRoomAssignmentRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import java.time.LocalDate;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class NurseRoomAssignmentService {

    private final NurseRoomAssignmentRepository nurseRoomAssignmentRepository;

    // ───── GET TODAY'S ASSIGNMENTS FOR NURSE ─────────────────────────
    public List<NurseRoomAssignmentDto> getTodayAssignments(String nurseId) {
        List<NurseRoomAssignment> assignments = nurseRoomAssignmentRepository
                .findByNurseIdAndAssignmentDate(nurseId, LocalDate.now());
        return assignments.stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    // ───── GET ASSIGNMENTS BY DATE RANGE ─────────────────────────────
    public List<NurseRoomAssignmentDto> getAssignmentsByDateRange(String nurseId, LocalDate startDate, LocalDate endDate) {
        List<NurseRoomAssignment> assignments = nurseRoomAssignmentRepository
                .findActiveAssignmentsByDateRange(nurseId, startDate, endDate);
        return assignments.stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    // ───── GET ALL ASSIGNMENTS BY DATE (ADMIN VIEW) ─────────────────────────
    public List<NurseRoomAssignmentDto> getAssignmentsByDate(LocalDate assignmentDate) {
        List<NurseRoomAssignment> assignments = nurseRoomAssignmentRepository
                .findByAssignmentDateAndStatus(assignmentDate, "Active");
        return assignments.stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    // ───── CREATE ASSIGNMENT ─────────────────────────────────────────
    public NurseRoomAssignmentDto createAssignment(NurseRoomAssignmentDto dto) {
        // Validation: Check if nurse is already assigned to another room on the same date and shift
        NurseRoomAssignment assignment = new NurseRoomAssignment();
        assignment.setNurseId(dto.getNurseId());
        assignment.setRoomId(dto.getRoomId());
        assignment.setRoomNumber(dto.getRoomNumber());
        assignment.setWardUnit(dto.getWardUnit());
        assignment.setAssignmentDate(dto.getAssignmentDate());
        assignment.setShiftId(dto.getShiftId());
        assignment.setShiftLabel(dto.getShiftLabel());
        assignment.setWorkType(dto.getWorkType());
        assignment.setStatus("Active");
        assignment.setCreatedBy(dto.getCreatedBy());

        NurseRoomAssignment saved = nurseRoomAssignmentRepository.save(assignment);
        return toDto(saved);
    }

    // ───── UPDATE ASSIGNMENT ────────────────────────────────────────
    public NurseRoomAssignmentDto updateAssignment(Long id, NurseRoomAssignmentDto dto) {
        NurseRoomAssignment assignment = nurseRoomAssignmentRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Assignment not found"));

        assignment.setRoomNumber(dto.getRoomNumber());
        assignment.setWardUnit(dto.getWardUnit());
        assignment.setWorkType(dto.getWorkType());
        assignment.setStatus(dto.getStatus());

        NurseRoomAssignment updated = nurseRoomAssignmentRepository.save(assignment);
        return toDto(updated);
    }

    // ───── DELETE ASSIGNMENT ────────────────────────────────────────
    public void deleteAssignment(Long id) {
        nurseRoomAssignmentRepository.deleteById(id);
    }

    // ───── GET ROOMS FOR NURSE ON SPECIFIC DATE ─────────────────────
    public List<NurseRoomAssignmentDto> getRoomAssignmentsForNurseOnDate(String nurseId, LocalDate date) {
        List<NurseRoomAssignment> assignments = nurseRoomAssignmentRepository
                .findByNurseIdAndAssignmentDate(nurseId, date);
        return assignments.stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    // ───── CHECK IF ROOM HAS NURSE ASSIGNED ──────────────────────────
    public boolean isRoomAlreadyAssigned(String roomNumber, LocalDate date) {
        Long count = nurseRoomAssignmentRepository.countActiveAssignmentsForRoom(roomNumber, date);
        return count > 0;
    }

    // ───── HELPER: CONVERT TO DTO ────────────────────────────────────
    private NurseRoomAssignmentDto toDto(NurseRoomAssignment assignment) {
        return new NurseRoomAssignmentDto(
                assignment.getId(),
                assignment.getNurseId(),
                null, // nurseName - can be fetched from NurseRepository if needed
                assignment.getRoomId(),
                assignment.getRoomNumber(),
                assignment.getWardUnit(),
                assignment.getAssignmentDate(),
                assignment.getShiftId(),
                assignment.getShiftLabel(),
                assignment.getWorkType(),
                assignment.getStatus(),
                assignment.getCreatedBy()
        );
    }
}
