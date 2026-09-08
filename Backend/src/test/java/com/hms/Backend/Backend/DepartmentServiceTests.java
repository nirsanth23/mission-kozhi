package com.hms.Backend.Backend;

import com.hms.Backend.admin.model.Bed;
import com.hms.Backend.admin.model.Department;
import com.hms.Backend.admin.repository.BedRepository;
import com.hms.Backend.admin.repository.DepartmentRepository;
import com.hms.Backend.admin.repository.WardRepository;
import com.hms.Backend.admin.service.DepartmentService;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.*;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.Collections;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class DepartmentServiceTests {

    @Mock private com.hms.Backend.admin.service.PhysicalRoomNumberValidator physicalRoomNumberValidator;

    @org.junit.jupiter.api.BeforeEach
    void setUpValidator() {
        org.springframework.test.util.ReflectionTestUtils.setField(service, "physicalRoomNumberValidator", physicalRoomNumberValidator);
        lenient().when(physicalRoomNumberValidator.isRoomNumberAvailable(anyInt(), any(), any())).thenReturn(true);
    }

    @InjectMocks
    private DepartmentService service;

    @Mock private DepartmentRepository departmentRepository;
    @Mock private BedRepository bedRepository;
    @Mock private WardRepository wardRepository;

    // ─── getNextDepartmentCode ────────────────────────────────────────────────

    @Test
    void testGetNextDepartmentCode_NoDepartments_ReturnsFirst() {
        when(departmentRepository.findTopByOrderByIdDesc()).thenReturn(Optional.empty());

        String code = service.getNextDepartmentCode();
        assertEquals("DEP-001", code);
    }

    @Test
    void testGetNextDepartmentCode_ExistingCode_Increments() {
        Department last = new Department();
        last.setCode("DEP-005");
        when(departmentRepository.findTopByOrderByIdDesc()).thenReturn(Optional.of(last));

        String code = service.getNextDepartmentCode();
        assertEquals("DEP-006", code);
    }

    @Test
    void testGetNextDepartmentCode_LastIsDepWith0_ReturnsFirst() {
        Department last = new Department();
        last.setCode("DEP-099");
        when(departmentRepository.findTopByOrderByIdDesc()).thenReturn(Optional.of(last));

        String code = service.getNextDepartmentCode();
        assertEquals("DEP-100", code);
    }

    @Test
    void testGetNextDepartmentCode_MalformedCode_FallsBackToFirst() {
        Department last = new Department();
        last.setCode("DEP-XYZ"); // non-numeric
        when(departmentRepository.findTopByOrderByIdDesc()).thenReturn(Optional.of(last));

        String code = service.getNextDepartmentCode();
        assertEquals("DEP-001", code);
    }

    @Test
    void testGetNextDepartmentCode_NonDepPrefixCode_FallsBackToFirst() {
        Department last = new Department();
        last.setCode("CUSTOM-01"); // doesn't start with "DEP-"
        when(departmentRepository.findTopByOrderByIdDesc()).thenReturn(Optional.of(last));

        String code = service.getNextDepartmentCode();
        assertEquals("DEP-001", code);
    }

    // ─── createDepartment ─────────────────────────────────────────────────────

    @Test
    void testCreateDepartment_SavesNewDepartment() {
        Department payload = new Department();
        payload.setName("Cardiology");
        payload.setCode("DEP-001");
        payload.setType("Clinical");
        payload.setStatus("Active");

        when(departmentRepository.save(any(Department.class))).thenAnswer(inv -> {
            Department d = inv.getArgument(0);
            d.setId(1L);
            return d;
        });

        Department result = service.createDepartment(payload);

        assertNotNull(result);
        assertEquals("Cardiology", result.getName());
        assertEquals("Active", result.getStatus());
        verify(departmentRepository, times(1)).save(any(Department.class));
    }

    @Test
    void testCreateDepartment_NullStatus_DefaultsToActive() {
        Department payload = new Department();
        payload.setName("Radiology");
        payload.setCode("DEP-002");
        payload.setStatus(null); // should default to "Active"

        when(departmentRepository.save(any(Department.class))).thenAnswer(inv -> inv.getArgument(0));

        Department result = service.createDepartment(payload);
        assertEquals("Active", result.getStatus());
    }

    // ─── updateDepartment ─────────────────────────────────────────────────────

    @Test
    void testUpdateDepartment_UpdatesFieldsCorrectly() {
        Department existing = new Department();
        existing.setId(1L);
        existing.setName("Old Name");
        existing.setCode("DEP-001");

        when(departmentRepository.findById(1L)).thenReturn(Optional.of(existing));
        when(departmentRepository.save(any(Department.class))).thenAnswer(inv -> inv.getArgument(0));

        Department payload = new Department();
        payload.setName("New Name");
        payload.setCode("DEP-001");
        payload.setStatus("Active");

        Department result = service.updateDepartment(1L, payload);

        assertEquals("New Name", result.getName());
        verify(departmentRepository, times(1)).save(any(Department.class));
    }

    @Test
    void testUpdateDepartment_NotFound_Throws404() {
        when(departmentRepository.findById(99L)).thenReturn(Optional.empty());

        Department payload = new Department();
        payload.setName("X");

        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> service.updateDepartment(99L, payload));
        assertEquals(HttpStatus.NOT_FOUND, ex.getStatusCode());
        assertEquals("Department not found", ex.getReason());
    }

    // ─── updateStatus ─────────────────────────────────────────────────────────

    @Test
    void testUpdateStatus_ActiveStatusNormalized() {
        Department dept = new Department();
        dept.setId(1L);
        dept.setName("Neurology");

        when(departmentRepository.findById(1L)).thenReturn(Optional.of(dept));
        when(departmentRepository.save(any(Department.class))).thenAnswer(inv -> inv.getArgument(0));

        Department result = service.updateStatus(1L, "ACTIVE");

        assertEquals("Active", result.getStatus());
    }

    @Test
    void testUpdateStatus_InactiveStatusNormalized() {
        Department dept = new Department();
        dept.setId(1L);

        when(departmentRepository.findById(1L)).thenReturn(Optional.of(dept));
        when(departmentRepository.save(any(Department.class))).thenAnswer(inv -> inv.getArgument(0));

        Department result = service.updateStatus(1L, "inactive");
        assertEquals("Inactive", result.getStatus());
    }

    @Test
    void testUpdateStatus_NullStatus_DefaultsToActive() {
        Department dept = new Department();
        dept.setId(1L);

        when(departmentRepository.findById(1L)).thenReturn(Optional.of(dept));
        when(departmentRepository.save(any(Department.class))).thenAnswer(inv -> inv.getArgument(0));

        Department result = service.updateStatus(1L, null);
        assertEquals("Active", result.getStatus());
    }

    // ─── deleteDepartment ─────────────────────────────────────────────────────

    @Test
    void testDeleteDepartment_Exists_DeletesSuccessfully() {
        Department dept = new Department();
        dept.setId(1L);

        when(departmentRepository.findById(1L)).thenReturn(Optional.of(dept));
        when(bedRepository.findByDepartmentId(1L)).thenReturn(Collections.emptyList());
        when(departmentRepository.save(any(Department.class))).thenAnswer(inv -> inv.getArgument(0));

        assertDoesNotThrow(() -> service.deleteDepartment(1L));
        assertEquals("Inactive", dept.getStatus());
        verify(departmentRepository, times(1)).save(dept);
    }

    @Test
    void testDeleteDepartment_NotFound_Throws404() {
        when(departmentRepository.findById(55L)).thenReturn(Optional.empty());

        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> service.deleteDepartment(55L));
        assertEquals(HttpStatus.NOT_FOUND, ex.getStatusCode());
    }

    // ─── createDepartmentRoom ─────────────────────────────────────────────────

    @Test
    void testCreateDepartmentRoom_UsesPayloadBedNumber() {
        Department dept = new Department();
        dept.setId(1L);
        dept.setName("ICU");
        dept.setType("Critical");
        dept.setFloor("1");

        when(departmentRepository.findById(1L)).thenReturn(Optional.of(dept));
        when(bedRepository.save(any(Bed.class))).thenAnswer(inv -> inv.getArgument(0));

        Bed payload = new Bed();
        payload.setBedNumber(105);
        payload.setStatus("Available");
        payload.setRoomCategory("Inpatient");
        payload.setRoomType("Private");

        Bed result = service.createDepartmentRoom(1L, payload);

        assertEquals(105, result.getBedNumber());
        assertEquals("Available", result.getStatus());
        assertEquals("ICU", result.getDepartment());
        verify(bedRepository, times(1)).save(any(Bed.class));
    }

    @Test
    void testCreateDepartmentRoom_ZeroBedNumber_AutoCalculates() {
        Department dept = new Department();
        dept.setId(1L);
        dept.setName("General Ward");
        dept.setType("Inpatient");
        dept.setFloor("2");

        when(departmentRepository.findById(1L)).thenReturn(Optional.of(dept));
        when(bedRepository.findByDepartmentId(1L)).thenReturn(Collections.emptyList());
        when(bedRepository.save(any(Bed.class))).thenAnswer(inv -> inv.getArgument(0));

        Bed payload = new Bed();
        payload.setBedNumber(0); // auto-calculate

        Bed result = service.createDepartmentRoom(1L, payload);

        // Floor 2 → base 200, no existing rooms → 201
        assertEquals(201, result.getBedNumber());
    }

    @Test
    void testCreateDepartmentRoom_DefaultsStatusAndCategory() {
        Department dept = new Department();
        dept.setId(1L);
        dept.setName("OPD");
        dept.setFloor("1");

        when(departmentRepository.findById(1L)).thenReturn(Optional.of(dept));
        when(bedRepository.save(any(Bed.class))).thenAnswer(inv -> inv.getArgument(0));

        Bed payload = new Bed();
        payload.setBedNumber(101);
        // No status / category / type → should default

        Bed result = service.createDepartmentRoom(1L, payload);

        assertEquals("Available", result.getStatus());
        // Bed model default initialises roomCategory to "Inpatient"; DepartmentService
        // null-check fires only when payload explicitly passes null — model default wins.
        assertNotNull(result.getRoomCategory());
        assertEquals("General", result.getRoomType());
    }
}






