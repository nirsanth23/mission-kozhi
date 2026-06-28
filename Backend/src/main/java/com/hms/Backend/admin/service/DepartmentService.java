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

    public DepartmentService(DepartmentRepository departmentRepository, BedRepository bedRepository) {
        this.departmentRepository = departmentRepository;
        this.bedRepository = bedRepository;
    }

    @Transactional(readOnly = true)
    public List<Department> getDepartments() {
        return departmentRepository.findAll(Sort.by(Sort.Direction.ASC, "id"));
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
        department.setOpeningTime(payload.getOpeningTime());
        department.setClosingTime(payload.getClosingTime());
        department.setIs24x7(payload.getIs24x7() != null ? payload.getIs24x7() : false);
        department.setStatus(payload.getStatus() != null ? payload.getStatus() : "Active");

        department.getWorkingDays().clear();
        if (payload.getWorkingDays() != null) {
            department.getWorkingDays().addAll(payload.getWorkingDays());
        }

        department.getServices().clear();
        if (payload.getServices() != null) {
            payload.getServices().forEach(s -> {
                com.hms.Backend.admin.model.DepartmentServiceEntity svc = new com.hms.Backend.admin.model.DepartmentServiceEntity();
                svc.setName(s.getName());
                svc.setDescription(s.getDescription());
                department.addService(svc);
            });
        }

        department.getStaffAssignments().clear();
        int docs = 0;
        int nurses = 0;
        if (payload.getStaffAssignments() != null) {
            for (com.hms.Backend.admin.model.DepartmentStaffEntity s : payload.getStaffAssignments()) {
                com.hms.Backend.admin.model.DepartmentStaffEntity st = new com.hms.Backend.admin.model.DepartmentStaffEntity();
                st.setStaffId(s.getStaffId());
                st.setRole(s.getRole());
                st.setEmpId(s.getEmpId());
                department.addStaffAssignment(st);

                if ("Doctor".equalsIgnoreCase(s.getRole())) docs++;
                if ("Nurse".equalsIgnoreCase(s.getRole())) nurses++;
            }
        }
        
        department.setTotalDoctors(docs);
        department.setTotalNurses(nurses);
        department.setTotalStaff(department.getStaffAssignments().size());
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

        long activeStaff = departments.stream()
            .mapToLong(d -> d.getStaffAssignments() != null ? d.getStaffAssignments().size() : 0)
            .sum();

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
}
