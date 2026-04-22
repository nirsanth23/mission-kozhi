package com.hms.Backend.admin.service;

import com.hms.Backend.admin.dto.DressingRoomAssignmentDto;
import com.hms.Backend.admin.model.DressingRoomAssignment;
import com.hms.Backend.admin.repository.DressingRoomAssignmentRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import java.time.LocalDate;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class DressingRoomAssignmentService {

    private final DressingRoomAssignmentRepository dressingRoomAssignmentRepository;

    // ───── GET TODAY'S ASSIGNMENTS FOR NURSE ─────────────────────────
    public List<DressingRoomAssignmentDto> getTodayAssignments(String nurseId) {
        List<DressingRoomAssignment> assignments = dressingRoomAssignmentRepository
                .findByNurseIdAndAssignmentDate(nurseId, LocalDate.now());
        return assignments.stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    // ───── GET ALL ASSIGNMENTS BY DATE ───────────────────────────────
    public List<DressingRoomAssignmentDto> getAssignmentsByDate(LocalDate date) {
        List<DressingRoomAssignment> assignments = dressingRoomAssignmentRepository
                .findActiveAssignmentsByDate(date);
        return assignments.stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    // ───── CREATE ASSIGNMENT ─────────────────────────────────────────
    public DressingRoomAssignmentDto createAssignment(DressingRoomAssignmentDto dto) {
        DressingRoomAssignment assignment = new DressingRoomAssignment();
        assignment.setRoomId(dto.getRoomId());
        assignment.setRoomName(dto.getRoomName());
        assignment.setNurseId(dto.getNurseId());
        assignment.setNurseName(dto.getNurseName());
        assignment.setAssignmentDate(dto.getAssignmentDate());
        assignment.setShiftId(dto.getShiftId());
        assignment.setShiftLabel(dto.getShiftLabel());
        assignment.setCapacity(dto.getCapacity());
        assignment.setStatus("Active");
        assignment.setRemarks(dto.getRemarks());
        assignment.setCreatedBy(dto.getCreatedBy());

        DressingRoomAssignment saved = dressingRoomAssignmentRepository.save(assignment);
        return toDto(saved);
    }

    // ───── UPDATE ASSIGNMENT ────────────────────────────────────────
    public DressingRoomAssignmentDto updateAssignment(Long id, DressingRoomAssignmentDto dto) {
        DressingRoomAssignment assignment = dressingRoomAssignmentRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Assignment not found"));

        assignment.setRoomName(dto.getRoomName());
        assignment.setNurseId(dto.getNurseId());
        assignment.setNurseName(dto.getNurseName());
        assignment.setCapacity(dto.getCapacity());
        assignment.setStatus(dto.getStatus());
        assignment.setRemarks(dto.getRemarks());

        DressingRoomAssignment updated = dressingRoomAssignmentRepository.save(assignment);
        return toDto(updated);
    }

    // ───── DELETE ASSIGNMENT ────────────────────────────────────────
    public void deleteAssignment(Long id) {
        dressingRoomAssignmentRepository.deleteById(id);
    }

    // ───── GET ASSIGNMENTS FOR ROOM ──────────────────────────────────
    public List<DressingRoomAssignmentDto> getAssignmentsForRoom(Long roomId, LocalDate date) {
        List<DressingRoomAssignment> assignments = dressingRoomAssignmentRepository
                .findByRoomIdAndAssignmentDate(roomId, date);
        return assignments.stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    // ───── CHECK ROOM CAPACITY ───────────────────────────────────────
    public Integer getNurseCountForRoom(Long roomId, LocalDate date) {
        Long count = dressingRoomAssignmentRepository.countNursesAssignedToRoom(roomId, date);
        return count.intValue();
    }

    // ───── HELPER: CONVERT TO DTO ────────────────────────────────────
    private DressingRoomAssignmentDto toDto(DressingRoomAssignment assignment) {
        return new DressingRoomAssignmentDto(
                assignment.getId(),
                assignment.getRoomId(),
                assignment.getRoomName(),
                assignment.getNurseId(),
                assignment.getNurseName(),
                assignment.getAssignmentDate(),
                assignment.getShiftId(),
                assignment.getShiftLabel(),
                assignment.getCapacity(),
                assignment.getStatus(),
                assignment.getRemarks(),
                assignment.getCreatedBy()
        );
    }
}
