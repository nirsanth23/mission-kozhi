package com.hms.Backend.admin.controller;

import java.util.List;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.hms.Backend.admin.annotation.Auditable;
import com.hms.Backend.admin.dto.AdminRoleDto;
import com.hms.Backend.admin.service.AdminRoleService;

@RestController
@RequestMapping("/api/admin/settings/roles")
@ConditionalOnProperty(name = "admin.role.enabled", havingValue = "true", matchIfMissing = true)
public class AdminRoleController {

    private final AdminRoleService adminRoleService;

    public AdminRoleController(AdminRoleService adminRoleService) {
        this.adminRoleService = adminRoleService;
    }

    @GetMapping
    public List<AdminRoleDto> getRoles() {
        return adminRoleService.getRoles();
    }

    @PostMapping
    @Auditable(action = "CREATE", module = "User Management")
    public AdminRoleDto createRole(@RequestBody AdminRoleDto role) {
        return adminRoleService.createRole(role);
    }

    @PutMapping("/{id}")
    @Auditable(action = "UPDATE", module = "User Management")
    public AdminRoleDto updateRole(@PathVariable Long id, @RequestBody AdminRoleDto role) {
        return adminRoleService.updateRole(id, role);
    }

    @DeleteMapping("/{id}")
    @Auditable(action = "DELETE", module = "User Management")
    public void deleteRole(@PathVariable Long id) {
        adminRoleService.deleteRole(id);
    }
}

