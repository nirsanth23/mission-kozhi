package com.hms.Backend.admin.controller;

import java.util.List;
import java.util.Map;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.hms.Backend.admin.model.Department;
import com.hms.Backend.admin.service.DepartmentService;

@RestController
@RequestMapping({"/api/admin/settings/departments", "/api/admin/departments"})
@ConditionalOnProperty(name = "admin.department.enabled", havingValue = "true", matchIfMissing = true)
public class DepartmentController {

    private final DepartmentService departmentService;

    public DepartmentController(DepartmentService departmentService) {
        this.departmentService = departmentService;
    }

    @GetMapping
    public List<Department> getDepartments() {
        return departmentService.getDepartments();
    }

    @GetMapping({"/dashboard", "/stats"})
    public com.hms.Backend.admin.dto.DepartmentDashboardStats getDashboardStats() {
        return departmentService.getDepartmentDashboardStats();
    }

    @GetMapping("/next-code")
    public Map<String, String> getNextCode() {
        return Map.of("code", departmentService.getNextDepartmentCode());
    }

    @PostMapping
    public Department createDepartment(@RequestBody Department department) {
        return departmentService.createDepartment(department);
    }

    @PutMapping("/{id}")
    public Department updateDepartment(@PathVariable Long id, @RequestBody Department department) {
        return departmentService.updateDepartment(id, department);
    }

    @PatchMapping("/{id}/status")
    public Department updateDepartmentStatus(@PathVariable Long id, @RequestBody Map<String, String> payload) {
        return departmentService.updateStatus(id, payload.get("status"));
    }

    @DeleteMapping("/{id}")
    public void deleteDepartment(@PathVariable Long id) {
        departmentService.deleteDepartment(id);
    }

    @GetMapping("/{id}/rooms")
    public List<com.hms.Backend.admin.model.Bed> getDepartmentRooms(@PathVariable Long id) {
        return departmentService.getRoomsForDepartment(id);
    }

    @PostMapping("/{id}/rooms")
    public com.hms.Backend.admin.model.Bed createDepartmentRoom(@PathVariable Long id, @RequestBody com.hms.Backend.admin.model.Bed payload) {
        return departmentService.createDepartmentRoom(id, payload);
    }

    @GetMapping("/{id}/rooms/next-number")
    public Map<String, Integer> getNextRoomNumber(@PathVariable Long id) {
        return Map.of("nextNumber", departmentService.getNextRoomNumberForDepartment(id));
    }
}


