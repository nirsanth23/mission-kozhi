package com.hms.Backend.admin.service;

import com.hms.Backend.admin.model.Bed;
import com.hms.Backend.admin.model.ConsultationRoom;
import com.hms.Backend.admin.repository.BedRepository;
import com.hms.Backend.admin.repository.ConsultationRoomRepository;
import org.springframework.stereotype.Service;

import java.util.Optional;

@Service
public class PhysicalRoomNumberValidator {

    private final BedRepository bedRepository;
    private final ConsultationRoomRepository consultationRoomRepository;

    public PhysicalRoomNumberValidator(BedRepository bedRepository, ConsultationRoomRepository consultationRoomRepository) {
        this.bedRepository = bedRepository;
        this.consultationRoomRepository = consultationRoomRepository;
    }

    /**
     * Checks if a room number is globally available across the hospital.
     *
     * @param roomNumber             The proposed room number as a String.
     * @param excludeBedId           If updating a Bed, pass its ID to exclude it from the check (pass null if creating).
     * @param excludeConsultationId  If updating a ConsultationRoom, pass its ID to exclude it from the check (pass null if creating).
     * @return true if the room number is completely available.
     */
    public boolean isRoomNumberAvailable(String roomNumber, Long excludeBedId, Long excludeConsultationId) {
        if (roomNumber == null || roomNumber.trim().isEmpty()) {
            return false;
        }

        // 1. Check ConsultationRooms
        Optional<ConsultationRoom> existingConsultation = consultationRoomRepository.findByRoomNumber(roomNumber);
        if (existingConsultation.isPresent()) {
            if (excludeConsultationId == null || !existingConsultation.get().getId().equals(excludeConsultationId)) {
                return false; // Another consultation room has this number
            }
        }

        // 2. Check Beds
        try {
            int bedNumber = Integer.parseInt(roomNumber.trim());
            Optional<Bed> existingBed = bedRepository.findByBedNumber(bedNumber);
            if (existingBed.isPresent()) {
                if (excludeBedId == null || !existingBed.get().getId().equals(excludeBedId)) {
                    return false; // Another bed has this number
                }
            }
        } catch (NumberFormatException e) {
            // If roomNumber is not an integer, it cannot match a Bed's integer bedNumber.
        }

        return true;
    }

    /**
     * Checks if a room number is globally available across the hospital.
     * Convenience method for Bed endpoints.
     */
    public boolean isRoomNumberAvailable(int bedNumber, Long excludeBedId, Long excludeConsultationId) {
        return isRoomNumberAvailable(String.valueOf(bedNumber), excludeBedId, excludeConsultationId);
    }
}
