package com.hms.Backend.admin.service;

import java.util.List;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.data.domain.Sort;
import static org.springframework.http.HttpStatus.NOT_FOUND;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.hms.Backend.admin.model.Department;
import com.hms.Backend.admin.repository.DepartmentRepository;

import com.hms.Backend.admin.repository.BedRepository;
import com.hms.Backend.admin.dto.DepartmentDashboardStats;
import com.hms.Backend.admin.model.Bed;

@Service
@ConditionalOnProperty(name = "admin.department.enabled", havingValue = "true", matchIfMissing = true)
public class DepartmentService {

    private final DepartmentRepository departmentRepository;
    private final BedRepository bedRepository;
    private final com.hms.Backend.admin.repository.WardRepository wardRepository;

    public DepartmentService(DepartmentRepository departmentRepository, BedRepository bedRepository, com.hms.Backend.admin.repository.WardRepository wardRepository) {
        this.departmentRepository = departmentRepository;
        this.bedRepository = bedRepository;
        this.wardRepository = wardRepository;
    }

    @Transactional(readOnly = true)
    public List<Department> getDepartments() {
        return departmentRepository.findAll(Sort.by(Sort.Direction.ASC, "id"));
    }

    @Transactional(readOnly = true)
    public String getNextDepartmentCode() {
        return departmentRepository.findTopByOrderByIdDesc()
            .map(dept -> {
                String lastCode = dept.getCode();
                if (lastCode != null && lastCode.startsWith("DEP-")) {
                    try {
                        int num = Integer.parseInt(lastCode.substring(4));
                        return String.format("DEP-%03d", num + 1);
                    } catch (NumberFormatException e) {
                        return "DEP-001";
                    }
                }
                return "DEP-001";
            })
            .orElse("DEP-001");
    }

    @Transactional
    public Department createDepartment(Department payload) {
        Department department = new Department();
        updateEntityFromPayload(department, payload);
        return departmentRepository.save(department);
    }

    @Transactional
    public Department updateDepartment(Long id, Department payload) {
        Department department = findOrThrow(id);
        updateEntityFromPayload(department, payload);
        return departmentRepository.save(department);
    }

    private void updateEntityFromPayload(Department department, Department payload) {
        department.setName(payload.getName());
        department.setCode(payload.getCode());
        department.setType(payload.getType());
        department.setDescription(payload.getDescription());
        department.setBuilding(payload.getBuilding());
        department.setFloor(payload.getFloor());
        department.setRoom(payload.getRoom());
        department.setHodName(payload.getHodName());
        department.setHeadOfDepartmentId(payload.getHeadOfDepartmentId());
        department.setPhone(payload.getPhone());
        department.setEmail(payload.getEmail());
        department.setEmergencyContact(payload.getEmergencyContact());
        department.setStatus(payload.getStatus() != null ? payload.getStatus() : "Active");

        department.getWards().clear();
        if (payload.getWards() != null) {
            for (com.hms.Backend.admin.model.Ward payloadWard : payload.getWards()) {
                if (payloadWard.getId() != null) {
                    wardRepository.findById(payloadWard.getId()).ifPresent(department::addWard);
                }
            }
        }
    }

    @Transactional
    public Department updateStatus(Long id, String status) {
        Department department = findOrThrow(id);
        department.setStatus(normalizeStatus(status));
        return departmentRepository.save(department);
    }

    @Transactional
    public void deleteDepartment(Long id) {
        Department department = findOrThrow(id);
        departmentRepository.delete(department);
    }

    @Transactional(readOnly = true)
    public DepartmentDashboardStats getDepartmentDashboardStats() {
        List<Department> departments = departmentRepository.findAll();
        long totalDepts = departments.size();
        
        long hodsAssigned = departments.stream()
            .filter(d -> d.getHeadOfDepartmentId() != null || (d.getHodName() != null && !d.getHodName().isBlank()))
            .count();
        String hodRatio = hodsAssigned + "/" + (totalDepts > 0 ? totalDepts : 1);

        long activeStaff = 0;

        List<Bed> allBeds = bedRepository.findAll();
        long occupied = allBeds.stream()
            .filter(b -> b.getStatus() != null && !b.getStatus().equalsIgnoreCase("Available"))
            .count();
        int avgBedUtil = allBeds.isEmpty() ? 0 : (int) Math.round(((double) occupied / allBeds.size()) * 100);

        return new DepartmentDashboardStats(totalDepts, activeStaff, hodRatio, avgBedUtil);
    }

    private Department findOrThrow(Long id) {
        return departmentRepository.findById(id)
            .orElseThrow(() -> new ResponseStatusException(NOT_FOUND, "Department not found"));
    }

    private String normalizeStatus(String status) {
        if (status == null || status.isBlank()) {
            return "active";
        }
        return "inactive".equalsIgnoreCase(status) ? "inactive" : "active";
    }
    @Transactional(readOnly = true)
    public List<Bed> getRoomsForDepartment(Long departmentId) {
        return bedRepository.findByDepartmentId(departmentId);
    }

    @Transactional(readOnly = true)
    public int getNextRoomNumberForDepartment(Long departmentId) {
        Department dept = findOrThrow(departmentId);
        int floorNum = 1;
        try {
            String floorStr = dept.getFloor() != null ? dept.getFloor().replaceAll("[^0-9]", "") : "";
            if (!floorStr.isEmpty()) {
                floorNum = Integer.parseInt(floorStr);
            }
        } catch (Exception e) {}

        int maxRoomNum = floorNum * 100;
        List<Bed> deptRooms = bedRepository.findByDepartmentId(departmentId);
        for (Bed bed : deptRooms) {
            if (bed.getBedNumber() > maxRoomNum) {
                maxRoomNum = bed.getBedNumber();
            }
        }
        return maxRoomNum + 1;
    }

    @Transactional
    public Bed createDepartmentRoom(Long departmentId, Bed payload) {
        Department dept = findOrThrow(departmentId);
        Bed room = new Bed();
        room.setDepartmentId(dept.getId());
        room.setDepartment(dept.getName());
        room.setDepartmentCategory(dept.getType());
        room.setWardUnit(dept.getName()); // Use department name as wardUnit for backwards compatibility
        room.setStatus(payload.getStatus() != null ? payload.getStatus() : "Available");
        room.setRoomCategory(payload.getRoomCategory() != null ? payload.getRoomCategory() : "Service");
        room.setRoomType(payload.getRoomType() != null ? payload.getRoomType() : "General");
        
        int roomNum = payload.getBedNumber();
        if (roomNum <= 0) {
            roomNum = getNextRoomNumberForDepartment(departmentId);
        }
        room.setBedNumber(roomNum);
        
        return bedRepository.save(room);
    }
}
