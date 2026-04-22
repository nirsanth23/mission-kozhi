package com.hms.Backend.admin.service;

import com.hms.Backend.admin.dto.OutpatientRoomAssignmentDto;
import com.hms.Backend.admin.model.OutpatientRoomAssignment;
import com.hms.Backend.admin.repository.OutpatientRoomAssignmentRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import java.time.LocalDate;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class OutpatientRoomAssignmentService {

    private final OutpatientRoomAssignmentRepository outpatientRoomAssignmentRepository;

    // ───── GET TODAY'S ASSIGNMENTS FOR NURSE ─────────────────────────
    public List<OutpatientRoomAssignmentDto> getTodayAssignments(String nurseId) {
        List<OutpatientRoomAssignment> assignments = outpatientRoomAssignmentRepository
                .findByNurseIdAndAssignmentDate(nurseId, LocalDate.now());
        return assignments.stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    // ───── GET ASSIGNMENTS FOR DOCTOR TODAY ──────────────────────────
    public List<OutpatientRoomAssignmentDto> getTodayAssignmentsForDoctor(String doctorId) {
        List<OutpatientRoomAssignment> assignments = outpatientRoomAssignmentRepository
                .findByDoctorIdAndAssignmentDate(doctorId, LocalDate.now());
        return assignments.stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    // ───── GET ALL ASSIGNMENTS BY DATE ───────────────────────────────
    public List<OutpatientRoomAssignmentDto> getAssignmentsByDate(LocalDate date) {
        List<OutpatientRoomAssignment> assignments = outpatientRoomAssignmentRepository
                .findActiveAssignmentsByDate(date);
        return assignments.stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    // ───── CREATE ASSIGNMENT ─────────────────────────────────────────
    public OutpatientRoomAssignmentDto createAssignment(OutpatientRoomAssignmentDto dto) {
        // Validation: One room = One nurse only
        Long count = outpatientRoomAssignmentRepository.countActiveAssignmentsForRoom(
                dto.getRoomId(), dto.getAssignmentDate());
        
        if (count > 0) {
            throw new RuntimeException("Room already has a nurse assigned for this date");
        }

        OutpatientRoomAssignment assignment = new OutpatientRoomAssignment();
        assignment.setRoomId(dto.getRoomId());
        assignment.setRoomName(dto.getRoomName());
        assignment.setDoctorId(dto.getDoctorId());
        assignment.setDoctorName(dto.getDoctorName());
        assignment.setNurseId(dto.getNurseId());
        assignment.setNurseName(dto.getNurseName());
        assignment.setAssignmentDate(dto.getAssignmentDate());
        assignment.setShiftId(dto.getShiftId());
        assignment.setShiftLabel(dto.getShiftLabel());
        assignment.setStatus("Active");
        assignment.setRemarks(dto.getRemarks());
        assignment.setCreatedBy(dto.getCreatedBy());

        OutpatientRoomAssignment saved = outpatientRoomAssignmentRepository.save(assignment);
        return toDto(saved);
    }

    // ───── UPDATE ASSIGNMENT ────────────────────────────────────────
    public OutpatientRoomAssignmentDto updateAssignment(Long id, OutpatientRoomAssignmentDto dto) {
        OutpatientRoomAssignment assignment = outpatientRoomAssignmentRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Assignment not found"));

        assignment.setRoomName(dto.getRoomName());
        assignment.setDoctorId(dto.getDoctorId());
        assignment.setDoctorName(dto.getDoctorName());
        assignment.setNurseId(dto.getNurseId());
        assignment.setNurseName(dto.getNurseName());
        assignment.setStatus(dto.getStatus());
        assignment.setRemarks(dto.getRemarks());

        OutpatientRoomAssignment updated = outpatientRoomAssignmentRepository.save(assignment);
        return toDto(updated);
    }

    // ───── DELETE ASSIGNMENT ────────────────────────────────────────
    public void deleteAssignment(Long id) {
        outpatientRoomAssignmentRepository.deleteById(id);
    }

    // ───── GET ASSIGNMENTS FOR ROOM ──────────────────────────────────
    public List<OutpatientRoomAssignmentDto> getAssignmentsForRoom(Long roomId, LocalDate date) {
        List<OutpatientRoomAssignment> assignments = outpatientRoomAssignmentRepository
                .findByRoomIdAndAssignmentDate(roomId, date);
        return assignments.stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    // ───── HELPER: CONVERT TO DTO ────────────────────────────────────
    private OutpatientRoomAssignmentDto toDto(OutpatientRoomAssignment assignment) {
        return new OutpatientRoomAssignmentDto(
                assignment.getId(),
                assignment.getRoomId(),
                assignment.getRoomName(),
                assignment.getDoctorId(),
                assignment.getDoctorName(),
                assignment.getNurseId(),
                assignment.getNurseName(),
                assignment.getAssignmentDate(),
                assignment.getShiftId(),
                assignment.getShiftLabel(),
                assignment.getStatus(),
                assignment.getRemarks(),
                assignment.getCreatedBy()
        );
    }
}
