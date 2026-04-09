package com.hms.Backend.admin.service;

import java.io.IOException;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.data.domain.Sort;
import static org.springframework.http.HttpStatus.BAD_REQUEST;
import static org.springframework.http.HttpStatus.NOT_FOUND;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.hms.Backend.admin.dto.AdminRoleDto;
import com.hms.Backend.admin.model.AdminRole;
import com.hms.Backend.admin.repository.AdminRoleRepository;

@Service
@ConditionalOnProperty(name = "admin.role.enabled", havingValue = "true", matchIfMissing = true)
public class AdminRoleService {

    private static final TypeReference<LinkedHashMap<String, Map<String, Boolean>>> PERMISSIONS_TYPE =
        new TypeReference<>() { };

    private final AdminRoleRepository adminRoleRepository;
    private final ObjectMapper objectMapper;

    public AdminRoleService(AdminRoleRepository adminRoleRepository, ObjectMapper objectMapper) {
        this.adminRoleRepository = adminRoleRepository;
        this.objectMapper = objectMapper;
    }

    @Transactional
    public List<AdminRoleDto> getRoles() {
        return adminRoleRepository.findAll(Sort.by(Sort.Direction.ASC, "id"))
            .stream()
            .map(this::toDto)
            .toList();
    }

    @Transactional
    public AdminRoleDto createRole(AdminRoleDto payload) {
        validatePayload(payload, null);

        AdminRole role = new AdminRole();
        applyPayload(role, payload);
        return toDto(adminRoleRepository.save(role));
    }

    @Transactional
    public AdminRoleDto updateRole(Long id, AdminRoleDto payload) {
        AdminRole role = findOrThrow(id);
        validatePayload(payload, id);
        applyPayload(role, payload);
        return toDto(adminRoleRepository.save(role));
    }

    @Transactional
    public void deleteRole(Long id) {
        adminRoleRepository.delete(findOrThrow(id));
    }

    private AdminRole findOrThrow(Long id) {
        return adminRoleRepository.findById(id)
            .orElseThrow(() -> new ResponseStatusException(NOT_FOUND, "Role not found"));
    }

    private void validatePayload(AdminRoleDto payload, Long existingId) {
        if (payload == null) {
            throw new ResponseStatusException(BAD_REQUEST, "Role payload is required");
        }

        String normalizedName = payload.getName() == null ? "" : payload.getName().trim();
        String normalizedDescription = payload.getDescription() == null ? "" : payload.getDescription().trim();

        if (normalizedName.isEmpty() || normalizedDescription.isEmpty()) {
            throw new ResponseStatusException(BAD_REQUEST, "Role name and description are required");
        }

        boolean duplicate = existingId == null
            ? adminRoleRepository.existsByNameIgnoreCase(normalizedName)
            : adminRoleRepository.existsByNameIgnoreCaseAndIdNot(normalizedName, existingId);

        if (duplicate) {
            throw new ResponseStatusException(BAD_REQUEST, "Role name already exists");
        }
    }

    private void applyPayload(AdminRole role, AdminRoleDto payload) {
        role.setName(payload.getName().trim());
        role.setDescription(payload.getDescription().trim());
        Integer usersAssigned = payload.getUsersAssigned();
        role.setUsersAssigned(usersAssigned != null ? usersAssigned : 0);
        role.setStatus(normalizeStatus(payload.getStatus()));
        role.setPermissionsJson(writePermissions(payload.getPermissions()));
    }

    private AdminRoleDto toDto(AdminRole role) {
        AdminRoleDto dto = new AdminRoleDto();
        dto.setId(role.getId());
        dto.setName(role.getName());
        dto.setDescription(role.getDescription());
        dto.setUsersAssigned(role.getUsersAssigned());
        dto.setStatus(role.getStatus());
        dto.setPermissions(readPermissions(role.getPermissionsJson()));
        return dto;
    }

    private String normalizeStatus(String status) {
        return "Inactive".equalsIgnoreCase(status) ? "Inactive" : "Active";
    }

    private String writePermissions(Map<String, Map<String, Boolean>> permissions) {
        try {
            return objectMapper.writeValueAsString(permissions == null ? defaultPermissionState() : permissions);
        } catch (JsonProcessingException exception) {
            throw new ResponseStatusException(BAD_REQUEST, "Invalid permissions payload", exception);
        }
    }

    private Map<String, Map<String, Boolean>> readPermissions(String permissionsJson) {
        String sourceJson = permissionsJson == null || permissionsJson.isBlank()
            ? writePermissions(defaultPermissionState())
            : permissionsJson;

        try {
            return objectMapper.readValue(sourceJson, PERMISSIONS_TYPE);
        } catch (IOException exception) {
            throw new ResponseStatusException(BAD_REQUEST, "Could not read role permissions", exception);
        }
    }

    private LinkedHashMap<String, Map<String, Boolean>> defaultPermissionState() {
        LinkedHashMap<String, Map<String, Boolean>> permissions = new LinkedHashMap<>();
        permissions.put("Patient Management", buildPermissionGroup("View Patients", "Create Patient", "Edit Patient", "Discharge Patient"));
        permissions.put("Appointment Management", buildPermissionGroup("View Appointments", "Schedule Appointment", "Edit Appointment", "Cancel Appointment"));
        permissions.put("Lab Management", buildPermissionGroup("View Lab Orders", "Create Lab Order", "Update Lab Results", "Approve Reports"));
        permissions.put("Pharmacy", buildPermissionGroup("View Prescriptions", "Dispense Medication", "Manage Inventory"));
        permissions.put("Staff Management", buildPermissionGroup("View Staff", "Add Staff", "Edit Staff", "Assign Shifts"));
        permissions.put("Billing", buildPermissionGroup("View Bills", "Generate Invoice", "Approve Payments", "Refund Payments"));
        permissions.put("System Settings", buildPermissionGroup("Access Settings", "Manage Roles", "Backup Data", "Audit Logs"));
        return permissions;
    }

    private LinkedHashMap<String, Boolean> buildPermissionGroup(String... names) {
        LinkedHashMap<String, Boolean> group = new LinkedHashMap<>();
        for (String name : names) {
            group.put(name, false);
        }
        return group;
    }
}
