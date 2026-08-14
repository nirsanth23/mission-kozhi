package com.hms.Backend.admin.controller;

import com.hms.Backend.admin.model.AdminDoctorFeeConfig;
import com.hms.Backend.admin.model.ConsultationRoom;
import com.hms.Backend.admin.repository.AdminDoctorFeeConfigRepository;
import com.hms.Backend.admin.repository.ConsultationRoomRepository;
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
    private final AdminDoctorFeeConfigRepository feeConfigRepository;

    public ConsultationRoomController(ConsultationRoomRepository roomRepository, AdminDoctorFeeConfigRepository feeConfigRepository) {
        this.roomRepository = roomRepository;
        this.feeConfigRepository = feeConfigRepository;
    }

    @GetMapping
    public ResponseEntity<?> getAllRooms() {
        List<ConsultationRoom> rooms = roomRepository.findAll();
        List<AdminDoctorFeeConfig> configs = feeConfigRepository.findAll();

        List<Map<String, Object>> response = new ArrayList<>();

        for (ConsultationRoom room : rooms) {
            Map<String, Object> roomData = new LinkedHashMap<>();
            roomData.put("id", room.getId());
            roomData.put("roomNumber", room.getRoomNumber());
            roomData.put("doctorId", room.getDoctorId());
            roomData.put("doctorName", room.getDoctorName() != null ? room.getDoctorName() : "Unassigned");

            // Check if this room is assigned to any doctor
            String assignedDoctor = null;
            for (AdminDoctorFeeConfig config : configs) {
                if (room.getRoomNumber().equals(config.getRoomNumber())) {
                    assignedDoctor = config.getDoctorName();
                    break;
                }
            }

            if (room.getDoctorId() != null || assignedDoctor != null) {
                roomData.put("status", "Occupied");
                if (room.getDoctorId() == null && assignedDoctor != null) {
                    roomData.put("assignedDoctor", assignedDoctor);
                } else {
                    roomData.put("assignedDoctor", room.getDoctorName());
                }
            } else {
                roomData.put("status", "Available");
                roomData.put("assignedDoctor", null);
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

        if (roomRepository.existsByRoomNumber(roomNumber.trim())) {
            return ResponseEntity.badRequest().body(Map.of("message", "Room already exists"));
        }

        ConsultationRoom room = new ConsultationRoom(roomNumber.trim());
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
                // Unassign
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
            // Check if it is occupied
            List<AdminDoctorFeeConfig> configs = feeConfigRepository.findAll();
            boolean isOccupied = configs.stream().anyMatch(c -> room.getRoomNumber().equals(c.getRoomNumber()));
            
            if (isOccupied || room.getDoctorId() != null) {
                return ResponseEntity.badRequest().body(Map.of("message", "Cannot delete an occupied room"));
            }

            roomRepository.delete(room);
            return ResponseEntity.ok().body(Map.of("message", "Room deleted successfully"));
        }).orElse(ResponseEntity.notFound().build());
    }
}
