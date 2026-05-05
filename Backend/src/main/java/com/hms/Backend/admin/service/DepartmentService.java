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

@Service
@ConditionalOnProperty(name = "admin.department.enabled", havingValue = "true", matchIfMissing = true)
public class DepartmentService {

    private final DepartmentRepository departmentRepository;

    public DepartmentService(DepartmentRepository departmentRepository) {
        this.departmentRepository = departmentRepository;
    }

    @Transactional(readOnly = true)
    public List<Department> getDepartments() {
        return departmentRepository.findAll(Sort.by(Sort.Direction.ASC, "id"));
    }

    @Transactional
    public Department createDepartment(Department payload) {
        Department department = new Department();
        department.setName(payload.getName());
        department.setType(payload.getType());
        department.setDescription(payload.getDescription());
        department.setStatus(normalizeStatus(payload.getStatus()));
        return departmentRepository.save(department);
    }

    @Transactional
    public Department updateDepartment(Long id, Department payload) {
        Department department = findOrThrow(id);
        department.setName(payload.getName());
        department.setType(payload.getType());
        department.setDescription(payload.getDescription());
        department.setStatus(normalizeStatus(payload.getStatus()));
        return departmentRepository.save(department);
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
