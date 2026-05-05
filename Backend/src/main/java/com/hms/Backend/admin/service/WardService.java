package com.hms.Backend.admin.service;

import com.hms.Backend.admin.model.Bed;
import com.hms.Backend.admin.model.Ward;
import com.hms.Backend.admin.repository.BedRepository;
import com.hms.Backend.admin.repository.WardRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

@Service
public class WardService {

    @Autowired
    private WardRepository wardRepository;

    @Autowired
    private BedRepository bedRepository;

    @Transactional
    public Ward createWardWithRooms(Ward ward, int roomQuantity) {
        // 1. Save the Ward first
        Ward savedWard = wardRepository.save(ward);

        // 2. Determine Floor Number
        int floorNum = 1;
        try {
            // Extract numbers from strings like "1", "Floor 1", "1st Floor"
            String floorStr = ward.getFloor().replaceAll("[^0-9]", "");
            if (!floorStr.isEmpty()) {
                floorNum = Integer.parseInt(floorStr);
            }
        } catch (Exception e) {
            System.err.println("Error parsing floor: " + ward.getFloor());
        }

        // 3. Find current Max Room Number for this floor
        // We find all wards on this floor and their beds
        final int finalFloorNum = floorNum;
        List<Ward> wardsOnFloor = wardRepository.findAll().stream()
                .filter(w -> {
                    if (w.getFloor() == null) return false;
                    String wFloorStr = w.getFloor().replaceAll("[^0-9]", "");
                    return !wFloorStr.isEmpty() && Integer.parseInt(wFloorStr) == finalFloorNum;
                })
                .toList();

        int maxRoomNum = floorNum * 100; // e.g., 100 for Floor 1, 200 for Floor 2

        for (Ward w : wardsOnFloor) {
            List<Bed> beds = bedRepository.findByWardUnit(w.getName());
            for (Bed bed : beds) {
                if (bed.getBedNumber() > maxRoomNum) {
                    maxRoomNum = bed.getBedNumber();
                }
            }
        }

        // 4. Create Rooms (Beds)
        for (int i = 1; i <= roomQuantity; i++) {
            Bed room = new Bed();
            room.setBedNumber(maxRoomNum + i);
            room.setWardUnit(savedWard.getName());
            room.setRoomCategory("Inpatient"); // Default category
            room.setRoomType("General");      // Default type
            room.setStatus("Available");
            bedRepository.save(room);
        }

        // 5. Update Ward Capacity
        savedWard.setCapacity(roomQuantity);
        return wardRepository.save(savedWard);
    }

    public int getNextRoomNumberForWard(String wardName) {
        Optional<Ward> wardOpt = wardRepository.findAll().stream()
                .filter(w -> w.getName().equalsIgnoreCase(wardName))
                .findFirst();

        if (wardOpt.isEmpty()) return 101;

        Ward ward = wardOpt.get();
        int floorNum = 1;
        try {
            String floorStr = ward.getFloor().replaceAll("[^0-9]", "");
            if (!floorStr.isEmpty()) {
                floorNum = Integer.parseInt(floorStr);
            }
        } catch (Exception e) {}

        final int finalFloorNum = floorNum;
        List<Ward> wardsOnFloor = wardRepository.findAll().stream()
                .filter(w -> {
                    if (w.getFloor() == null) return false;
                    String wFloorStr = w.getFloor().replaceAll("[^0-9]", "");
                    return !wFloorStr.isEmpty() && Integer.parseInt(wFloorStr) == finalFloorNum;
                })
                .toList();

        int maxRoomNum = floorNum * 100;

        for (Ward w : wardsOnFloor) {
            List<Bed> beds = bedRepository.findByWardUnit(w.getName());
            for (Bed bed : beds) {
                if (bed.getBedNumber() > maxRoomNum) {
                    maxRoomNum = bed.getBedNumber();
                }
            }
        }

        return maxRoomNum + 1;
    }
}
