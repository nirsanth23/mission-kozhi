package com.hms.Backend.Backend;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.hms.Backend.admin.dto.AdminRoleDto;
import com.hms.Backend.admin.model.AdminRole;
import com.hms.Backend.admin.repository.AdminRoleRepository;
import com.hms.Backend.admin.service.AdminRoleService;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.*;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AdminRoleServiceTests {

    @InjectMocks
    private AdminRoleService service;

    @Mock private AdminRoleRepository adminRoleRepository;

    // Real ObjectMapper so permissions JSON serialization works properly
    private final ObjectMapper objectMapper = new ObjectMapper();

    @InjectMocks
    private AdminRoleService realService;

    // Helper: inject real ObjectMapper via constructor
    private AdminRoleService buildService() {
        return new AdminRoleService(adminRoleRepository, objectMapper);
    }

    private AdminRoleDto validPayload(String name) {
        AdminRoleDto dto = new AdminRoleDto();
        dto.setName(name);
        dto.setDescription("A test role for " + name);
        dto.setStatus("Active");
        dto.setUsersAssigned(3);
        return dto;
    }

    // ─── createRole ───────────────────────────────────────────────────────────

    @Test
    void testCreateRole_ValidPayload_SavesAndReturnsDto() {
        AdminRoleService svc = buildService();

        when(adminRoleRepository.existsByNameIgnoreCase("Doctor")).thenReturn(false);
        when(adminRoleRepository.save(any(AdminRole.class))).thenAnswer(inv -> {
            AdminRole r = inv.getArgument(0);
            r.setId(1L);
            return r;
        });

        AdminRoleDto result = svc.createRole(validPayload("Doctor"));

        assertEquals("Doctor", result.getName());
        assertEquals("A test role for Doctor", result.getDescription());
        assertEquals("Active", result.getStatus());
        assertNotNull(result.getPermissions()); // should include default permissions
        verify(adminRoleRepository, times(1)).save(any(AdminRole.class));
    }

    @Test
    void testCreateRole_DefaultsPermissionsToAllFalse() {
        AdminRoleService svc = buildService();

        when(adminRoleRepository.existsByNameIgnoreCase("Nurse")).thenReturn(false);
        when(adminRoleRepository.save(any(AdminRole.class))).thenAnswer(inv -> inv.getArgument(0));

        AdminRoleDto result = svc.createRole(validPayload("Nurse"));

        // All default permissions should exist and be false
        Map<String, Map<String, Boolean>> perms = result.getPermissions();
        assertNotNull(perms);
        assertTrue(perms.containsKey("Patient Management"));
        assertTrue(perms.containsKey("Billing"));
        assertTrue(perms.containsKey("Staff Management"));
        // All values should be false by default
        perms.values().forEach(group ->
            group.values().forEach(val -> assertFalse(val)));
    }

    @Test
    void testCreateRole_NullPayload_ThrowsBadRequest() {
        AdminRoleService svc = buildService();

        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> svc.createRole(null));
        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatusCode());
        assertEquals("Role payload is required", ex.getReason());
    }

    @Test
    void testCreateRole_EmptyName_ThrowsBadRequest() {
        AdminRoleService svc = buildService();

        AdminRoleDto dto = new AdminRoleDto();
        dto.setName("");
        dto.setDescription("Some desc");

        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> svc.createRole(dto));
        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatusCode());
        assertEquals("Role name and description are required", ex.getReason());
    }

    @Test
    void testCreateRole_EmptyDescription_ThrowsBadRequest() {
        AdminRoleService svc = buildService();

        AdminRoleDto dto = new AdminRoleDto();
        dto.setName("Admin");
        dto.setDescription("   ");

        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> svc.createRole(dto));
        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatusCode());
    }

    @Test
    void testCreateRole_DuplicateNameThrowsBadRequest() {
        AdminRoleService svc = buildService();

        when(adminRoleRepository.existsByNameIgnoreCase("Doctor")).thenReturn(true);

        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> svc.createRole(validPayload("Doctor")));
        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatusCode());
        assertEquals("Role name already exists", ex.getReason());
    }

    // ─── updateRole ───────────────────────────────────────────────────────────

    @Test
    void testUpdateRole_ExistingRole_UpdatesFields() {
        AdminRoleService svc = buildService();

        AdminRole existing = new AdminRole();
        existing.setId(5L);
        existing.setName("Old Name");
        existing.setDescription("Old Desc");

        when(adminRoleRepository.findById(5L)).thenReturn(Optional.of(existing));
        when(adminRoleRepository.existsByNameIgnoreCaseAndIdNot("New Name", 5L)).thenReturn(false);
        when(adminRoleRepository.save(any(AdminRole.class))).thenAnswer(inv -> inv.getArgument(0));

        AdminRoleDto payload = new AdminRoleDto();
        payload.setName("New Name");
        payload.setDescription("New Desc");

        AdminRoleDto result = svc.updateRole(5L, payload);

        assertEquals("New Name", result.getName());
        assertEquals("New Desc", result.getDescription());
    }

    @Test
    void testUpdateRole_NotFound_Throws404() {
        AdminRoleService svc = buildService();

        when(adminRoleRepository.findById(999L)).thenReturn(Optional.empty());

        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> svc.updateRole(999L, validPayload("Any")));
        assertEquals(HttpStatus.NOT_FOUND, ex.getStatusCode());
        assertEquals("Role not found", ex.getReason());
    }

    @Test
    void testUpdateRole_DuplicateNameOnAnotherRole_ThrowsBadRequest() {
        AdminRoleService svc = buildService();

        AdminRole existing = new AdminRole();
        existing.setId(5L);
        existing.setName("Nurse");
        existing.setDescription("desc");

        when(adminRoleRepository.findById(5L)).thenReturn(Optional.of(existing));
        when(adminRoleRepository.existsByNameIgnoreCaseAndIdNot("Doctor", 5L)).thenReturn(true);

        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> svc.updateRole(5L, validPayload("Doctor")));
        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatusCode());
        assertEquals("Role name already exists", ex.getReason());
    }

    // ─── deleteRole ───────────────────────────────────────────────────────────

    @Test
    void testDeleteRole_ExistingRole_DeletesSuccessfully() {
        AdminRoleService svc = buildService();

        AdminRole role = new AdminRole();
        role.setId(3L);

        when(adminRoleRepository.findById(3L)).thenReturn(Optional.of(role));
        doNothing().when(adminRoleRepository).delete(role);

        assertDoesNotThrow(() -> svc.deleteRole(3L));
        verify(adminRoleRepository, times(1)).delete(role);
    }

    @Test
    void testDeleteRole_NotFound_Throws404() {
        AdminRoleService svc = buildService();

        when(adminRoleRepository.findById(404L)).thenReturn(Optional.empty());

        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> svc.deleteRole(404L));
        assertEquals(HttpStatus.NOT_FOUND, ex.getStatusCode());
    }

    // ─── status normalization ─────────────────────────────────────────────────

    @Test
    void testCreateRole_InactiveStatusNormalized() {
        AdminRoleService svc = buildService();

        when(adminRoleRepository.existsByNameIgnoreCase("Temp")).thenReturn(false);
        when(adminRoleRepository.save(any(AdminRole.class))).thenAnswer(inv -> inv.getArgument(0));

        AdminRoleDto dto = validPayload("Temp");
        dto.setStatus("inactive"); // lowercase should normalize to "Inactive"

        AdminRoleDto result = svc.createRole(dto);
        assertEquals("Inactive", result.getStatus());
    }

    @Test
    void testCreateRole_UnknownStatusDefaultsToActive() {
        AdminRoleService svc = buildService();

        when(adminRoleRepository.existsByNameIgnoreCase("Temp2")).thenReturn(false);
        when(adminRoleRepository.save(any(AdminRole.class))).thenAnswer(inv -> inv.getArgument(0));

        AdminRoleDto dto = validPayload("Temp2");
        dto.setStatus("pending"); // unknown → should default to "Active"

        AdminRoleDto result = svc.createRole(dto);
        assertEquals("Active", result.getStatus());
    }
}
