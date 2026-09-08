package com.hms.Backend.admin.controller;

import com.hms.Backend.admin.model.ConsultationRoom;
import com.hms.Backend.admin.model.DoctorDutyConsultation;
import com.hms.Backend.admin.repository.ConsultationRoomRepository;
import com.hms.Backend.admin.repository.DoctorDutyConsultationRepository;
import com.hms.Backend.admin.util.RoomNumberMatcher;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/consultation-rooms")
public class ConsultationRoomController {

    private final ConsultationRoomRepository roomRepository;
    private final DoctorDutyConsultationRepository dutyRepository;
    private final com.hms.Backend.admin.service.PhysicalRoomNumberValidator physicalRoomNumberValidator;

    public ConsultationRoomController(ConsultationRoomRepository roomRepository, DoctorDutyConsultationRepository dutyRepository, com.hms.Backend.admin.service.PhysicalRoomNumberValidator physicalRoomNumberValidator) {
        this.roomRepository = roomRepository;
        this.dutyRepository = dutyRepository;
        this.physicalRoomNumberValidator = physicalRoomNumberValidator;
    }

    @GetMapping
    public ResponseEntity<?> getAllRooms(@RequestParam(required = false) String status) {
        List<ConsultationRoom> rooms = roomRepository.findAll();
        List<DoctorDutyConsultation> duties = dutyRepository.findAll();

        List<Map<String, Object>> response = new ArrayList<>();

        for (ConsultationRoom room : rooms) {
            // Determine computed status for this room
            String assignedDoctor = null;
            for (DoctorDutyConsultation d : duties) {
                if (RoomNumberMatcher.matches(room.getRoomNumber(), d.getAssignedRoom())) {
                    assignedDoctor = d.getDoctorName();
                    break;
                }
            }

            String computedStatus;
            if (room.getDoctorId() != null || assignedDoctor != null) {
                computedStatus = "Occupied";
            } else if ("Inactive".equalsIgnoreCase(room.getStatus())) {
                computedStatus = "Inactive";
            } else {
                computedStatus = "Available";
            }

            // Apply optional status filter (operational consumers may request Active rooms only)
            if (status != null && !status.isEmpty()) {
                // "Active" filter: include Available and Occupied rooms but NOT Inactive
                if ("Active".equalsIgnoreCase(status)) {
                    if ("Inactive".equalsIgnoreCase(computedStatus)) continue;
                } else {
                    // Exact match filter
                    if (!status.equalsIgnoreCase(computedStatus)) continue;
                }
            }

            Map<String, Object> roomData = new LinkedHashMap<>();
            roomData.put("id", room.getId());
            String rNum = room.getRoomNumber() != null ? room.getRoomNumber().trim() : "";
            if (!rNum.toLowerCase().startsWith("room") && !rNum.isEmpty()) {
                rNum = "Room " + rNum;
            }
            roomData.put("roomNumber", rNum);
            roomData.put("doctorId", room.getDoctorId());
            roomData.put("doctorName", room.getDoctorName() != null ? room.getDoctorName() : "Unassigned");
            roomData.put("departmentId", room.getDepartmentId());
            roomData.put("status", computedStatus);
            if (room.getDoctorId() == null && assignedDoctor != null) {
                roomData.put("assignedDoctor", assignedDoctor);
            } else {
                roomData.put("assignedDoctor", room.getDoctorName());
            }

            response.add(roomData);
        }

        return ResponseEntity.ok(response);
    }


    @PostMapping
    public ResponseEntity<?> createRoom(@RequestBody Map<String, String> payload) {
        String roomNumber = payload.get("roomNumber");
        if (roomNumber == null || roomNumber.trim().isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Room number is required"));
        }

                String floor = payload.get("floor");
        if (floor != null && !floor.trim().isEmpty()) {
            if (!roomNumber.trim().startsWith(floor.trim())) {
                return ResponseEntity.badRequest().body(Map.of("message", "Room number must start with the floor number."));
            }
        }

        if (!physicalRoomNumberValidator.isRoomNumberAvailable(roomNumber.trim(), null, null)) {
            return ResponseEntity.badRequest().body(Map.of("message", "Room number already exists in the hospital."));
        }

        ConsultationRoom room = new ConsultationRoom(roomNumber.trim());
        
        String departmentIdStr = payload.get("departmentId");
        if (departmentIdStr != null && !departmentIdStr.trim().isEmpty()) {
            try {
                room.setDepartmentId(Long.parseLong(departmentIdStr.trim()));
            } catch (NumberFormatException e) {
                // Ignore invalid format
            }
        }
        
        roomRepository.save(room);

        return ResponseEntity.ok(Map.of("message", "Room created successfully", "room", room));
    }

    @PutMapping("/{id}/assign-doctor")
    public ResponseEntity<?> assignDoctor(@PathVariable Long id, @RequestBody Map<String, String> payload) {
        return roomRepository.findById(id).map(room -> {
            String doctorId = payload.get("doctorId");
            String doctorName = payload.get("doctorName");

            if (doctorId != null && !doctorId.trim().isEmpty()) {
                room.setDoctorId(doctorId.trim());
                room.setDoctorName(doctorName != null && !doctorName.trim().isEmpty() ? doctorName.trim() : "Assigned");
            } else {
                room.setDoctorId(null);
                room.setDoctorName("Unassigned");
            }
            roomRepository.save(room);
            return ResponseEntity.ok(Map.of("message", "Doctor assignment updated", "room", room));
        }).orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteRoom(@PathVariable Long id) {
        return roomRepository.findById(id).map(room -> {
            List<DoctorDutyConsultation> duties = dutyRepository.findAll();
            boolean isOccupied = duties.stream().anyMatch(d -> room.getRoomNumber().equals(d.getAssignedRoom()) && (d.getIsOff() == null || !d.getIsOff()));
            
            if (isOccupied || room.getDoctorId() != null) {
                return ResponseEntity.badRequest().body(Map.of("message", "This Consultation Room has a current or upcoming clinical assignment and cannot be deactivated."));
            }

            room.setStatus("Inactive");
            roomRepository.save(room);
            return ResponseEntity.ok().body(Map.of("message", "Room deactivated successfully"));
        }).orElse(ResponseEntity.notFound().build());
    }

    @PutMapping("/{id}/reactivate")
    public ResponseEntity<?> reactivateRoom(@PathVariable Long id) {
        return roomRepository.findById(id).map(room -> {
            room.setStatus("Active");
            roomRepository.save(room);
            return ResponseEntity.ok().body(Map.of("message", "Room reactivated successfully"));
        }).orElse(ResponseEntity.notFound().build());
    }
}

