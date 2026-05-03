package com.hms.Backend.admin.controller;

import com.hms.Backend.admin.model.DoctorRoomAssignment;
import com.hms.Backend.admin.repository.DoctorRoomAssignmentRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/admin/doctor-room-assignments")
public class DoctorRoomAssignmentController {

    @Autowired
    private DoctorRoomAssignmentRepository doctorRoomAssignmentRepository;

    @GetMapping
    public List<DoctorRoomAssignment> getAllAssignments(@RequestParam(required = false) String date) {
        if (date != null && !date.isEmpty()) {
            return doctorRoomAssignmentRepository.findActiveAssignmentsOnDate(LocalDate.parse(date));
        }
        return doctorRoomAssignmentRepository.findAll();
    }

    @PostMapping
    public DoctorRoomAssignment createAssignment(@RequestBody DoctorRoomAssignment assignment) {
        return doctorRoomAssignmentRepository.save(assignment);
    }

    @GetMapping("/doctor/{doctorId}")
    public List<DoctorRoomAssignment> getAssignmentsByDoctor(@PathVariable String doctorId, @RequestParam(required = false) String date) {
        if (doctorId == null || doctorId.trim().isEmpty() || "undefined".equals(doctorId)) {
            return new java.util.ArrayList<>();
        }
        if (date != null && !date.isEmpty()) {
            return doctorRoomAssignmentRepository.findByDoctorIdOnDate(doctorId, LocalDate.parse(date));
        }
        return doctorRoomAssignmentRepository.findByDoctorIdAndStatusOrderByAssignmentDateDesc(doctorId, "Active");
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteAssignment(@PathVariable Long id) {
        return doctorRoomAssignmentRepository.findById(id)
                .map(assignment -> {
                    doctorRoomAssignmentRepository.delete(assignment);
                    return ResponseEntity.ok().<Void>build();
                })
                .orElse(ResponseEntity.notFound().build());
    }
}
