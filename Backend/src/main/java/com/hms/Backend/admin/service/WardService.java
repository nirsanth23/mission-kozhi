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

import com.hms.Backend.admin.model.Department;
import com.hms.Backend.admin.repository.DepartmentRepository;

@Service
public class WardService {

    @Autowired
    private WardRepository wardRepository;

    @Autowired
    private BedRepository bedRepository;

    @Autowired
    private DepartmentRepository departmentRepository;

    @Transactional
    public Ward createWardWithRooms(Ward ward, int roomQuantity) {
        if (ward.getDepartmentId() != null) {
            Optional<Department> deptOpt = departmentRepository.findById(ward.getDepartmentId());
            if (deptOpt.isPresent()) {
                Department dept = deptOpt.get();
                ward.setDepartmentName(dept.getName());
                ward.setDepartmentCode(dept.getCode());
                
                long wardCount = wardRepository.countByDepartmentId(dept.getId());
                String suffix = getSuffixFromCount(wardCount);
                String wardCode = dept.getName().replaceAll("\\s+", "") + "-" + dept.getCode() + "-" + suffix;
                
                // Ensure the generated ward code and name are unique
                while (wardRepository.findByWardCode(wardCode).isPresent() || wardRepository.findByNameIgnoreCase(wardCode).isPresent()) {
                    wardCount++;
                    suffix = getSuffixFromCount(wardCount);
                    wardCode = dept.getName().replaceAll("\\s+", "") + "-" + dept.getCode() + "-" + suffix;
                }

                ward.setWardCode(wardCode);
                
                // If name is not provided, use ward code as name
                if (ward.getName() == null || ward.getName().trim().isEmpty()) {
                    ward.setName(wardCode);
                }
            } else {
                throw new RuntimeException("Department not found");
            }
        } else {
            if (ward.getName() == null || ward.getName().trim().isEmpty()) {
                ward.setName("WARD-" + System.currentTimeMillis());
            }
        }

        if (ward.getClinicalAreaType() == null || ward.getClinicalAreaType().trim().isEmpty()) {
            ward.setClinicalAreaType("INPATIENT_WARD");
        }

        // Check for duplicate name
        if (wardRepository.findByNameIgnoreCase(ward.getName()).isPresent()) {
            throw new IllegalArgumentException("Ward with name '" + ward.getName() + "' already exists.");
        }

        // 1. Save the Ward first
        Ward savedWard = wardRepository.save(ward);

        // 2. Determine Floor Number
        int floorNum = 1;
        try {
            // Extract numbers from strings like "1", "Floor 1", "1st Floor"
            if (ward.getFloor() != null) {
                String floorStr = ward.getFloor().replaceAll("[^0-9]", "");
                if (!floorStr.isEmpty()) {
                    floorNum = Integer.parseInt(floorStr);
                }
            }
        } catch (Exception e) {
            System.err.println("Error parsing floor: " + ward.getFloor());
        }

        // 3. Find current Max Room Number for this floor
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
            List<Bed> beds = new java.util.ArrayList<>(bedRepository.findByWardUnit(w.getName()));
            if (w.getId() != null) {
                beds.addAll(bedRepository.findByWardId(w.getId()));
            }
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
            room.setWardId(savedWard.getId());
            room.setRoomCategory("Inpatient"); // Default category
            room.setRoomType("General");      // Default type
            room.setStatus("Available");
            room.setDepartmentId(savedWard.getDepartmentId());
            room.setDepartment(savedWard.getDepartmentName());
            room.setDepartmentCategory(savedWard.getCategory());
            bedRepository.save(room);
        }

        // 5. Update Ward Capacity
        savedWard.setCapacity(roomQuantity);
        savedWard = wardRepository.save(savedWard);

        // 6. Link to Department if departmentId is present (to satisfy Department module's assignedWards relation)
        if (savedWard.getDepartmentId() != null) {
            Optional<Department> deptOpt = departmentRepository.findById(savedWard.getDepartmentId());
            if (deptOpt.isPresent()) {
                Department dept = deptOpt.get();
                // Ensure no duplicate records in the join table
                final Long finalWardId = savedWard.getId();
                boolean alreadyAssigned = dept.getWards().stream().anyMatch(w -> w.getId().equals(finalWardId));
                if (!alreadyAssigned) {
                    dept.addWard(savedWard);
                    departmentRepository.save(dept);
                }
            }
        }
        
        return savedWard;
    }
    
    private String getSuffixFromCount(long count) {
        StringBuilder suffix = new StringBuilder();
        long num = count;
        while (num >= 0) {
            suffix.insert(0, (char) ('A' + (num % 26)));
            num = (num / 26) - 1;
        }
        return suffix.toString();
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
