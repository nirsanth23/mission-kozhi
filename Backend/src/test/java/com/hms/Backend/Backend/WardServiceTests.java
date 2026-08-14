package com.hms.Backend.Backend;

import com.hms.Backend.admin.model.Bed;
import com.hms.Backend.admin.model.Department;
import com.hms.Backend.admin.model.Ward;
import com.hms.Backend.admin.repository.BedRepository;
import com.hms.Backend.admin.repository.DepartmentRepository;
import com.hms.Backend.admin.repository.WardRepository;
import com.hms.Backend.admin.service.WardService;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.*;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Collections;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@org.mockito.junit.jupiter.MockitoSettings(strictness = org.mockito.quality.Strictness.LENIENT)
class WardServiceTests {

    @InjectMocks
    private WardService service;

    @Mock private WardRepository wardRepository;
    @Mock private BedRepository bedRepository;
    @Mock private DepartmentRepository departmentRepository;

    // ─── createWardWithRooms — no department ──────────────────────────────────

    @Test
    void testCreateWardWithRooms_NoDepartment_CreatesWardAndRooms() {
        Ward ward = new Ward();
        ward.setName("Ward-Alpha");
        ward.setFloor("1");
        // departmentId = null

        when(wardRepository.findByNameIgnoreCase("Ward-Alpha")).thenReturn(Optional.empty());
        when(wardRepository.save(any(Ward.class))).thenAnswer(inv -> {
            Ward w = inv.getArgument(0);
            w.setId(10L);
            return w;
        });
        when(wardRepository.findAll()).thenReturn(Collections.emptyList());
        when(bedRepository.findByWardUnit(anyString())).thenReturn(Collections.emptyList());
        when(bedRepository.findByWardId(anyLong())).thenReturn(Collections.emptyList());

        Ward result = service.createWardWithRooms(ward, 3);

        assertNotNull(result);
        assertEquals(3, result.getCapacity());
        // Should save 3 beds + 1 capacity update = 2 ward saves total
        verify(wardRepository, times(2)).save(any(Ward.class));
        verify(bedRepository, times(3)).save(any(Bed.class));
    }

    @Test
    void testCreateWardWithRooms_RoomNumbersStartFromFloorBase() {
        Ward ward = new Ward();
        ward.setName("Ward-Beta");
        ward.setFloor("2"); // floor 2 → base 200

        when(wardRepository.findByNameIgnoreCase("Ward-Beta")).thenReturn(Optional.empty());
        when(wardRepository.save(any(Ward.class))).thenAnswer(inv -> {
            Ward w = inv.getArgument(0);
            w.setId(20L);
            return w;
        });
        when(wardRepository.findAll()).thenReturn(Collections.emptyList());
        when(bedRepository.findByWardUnit(anyString())).thenReturn(Collections.emptyList());
        when(bedRepository.findByWardId(anyLong())).thenReturn(Collections.emptyList());

        ArgumentCaptor<Bed> bedCaptor = ArgumentCaptor.forClass(Bed.class);
        service.createWardWithRooms(ward, 2);

        verify(bedRepository, times(2)).save(bedCaptor.capture());
        List<Bed> savedBeds = bedCaptor.getAllValues();
        // Floor 2 base is 200 → rooms 201 and 202
        assertEquals(201, savedBeds.get(0).getBedNumber());
        assertEquals(202, savedBeds.get(1).getBedNumber());
    }

    @Test
    void testCreateWardWithRooms_DuplicateWardNameThrows() {
        Ward ward = new Ward();
        ward.setName("Duplicate Ward");
        ward.setFloor("1");

        when(wardRepository.findByNameIgnoreCase("Duplicate Ward")).thenReturn(Optional.of(new Ward()));

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class,
                () -> service.createWardWithRooms(ward, 2));
        assertTrue(ex.getMessage().contains("already exists"));
    }

    @Test
    void testCreateWardWithRooms_WithDepartment_SetsNameAndCode() {
        Ward ward = new Ward();
        ward.setDepartmentId(5L);
        ward.setFloor("1");
        // name is null → will use generated wardCode

        Department dept = new Department();
        dept.setId(5L);
        dept.setName("Cardiology");
        dept.setCode("DEP-005");

        when(departmentRepository.findById(5L)).thenReturn(Optional.of(dept));
        when(wardRepository.countByDepartmentId(5L)).thenReturn(0L);
        // No existing ward codes → first suffix "A"
        when(wardRepository.findByWardCode("Cardiology-DEP-005-A")).thenReturn(Optional.empty());
        when(wardRepository.findByNameIgnoreCase("Cardiology-DEP-005-A")).thenReturn(Optional.empty());
        when(wardRepository.save(any(Ward.class))).thenAnswer(inv -> {
            Ward w = inv.getArgument(0);
            w.setId(30L);
            return w;
        });
        when(wardRepository.findAll()).thenReturn(Collections.emptyList());
        when(bedRepository.findByWardUnit(anyString())).thenReturn(Collections.emptyList());
        when(bedRepository.findByWardId(anyLong())).thenReturn(Collections.emptyList());

        Ward result = service.createWardWithRooms(ward, 1);

        assertEquals("Cardiology", result.getDepartmentName());
        assertEquals("DEP-005", result.getDepartmentCode());
        assertEquals("Cardiology-DEP-005-A", result.getWardCode());
    }

    @Test
    void testCreateWardWithRooms_DepartmentNotFoundThrows() {
        Ward ward = new Ward();
        ward.setDepartmentId(999L);
        ward.setName("Orphan Ward");

        when(departmentRepository.findById(999L)).thenReturn(Optional.empty());

        RuntimeException ex = assertThrows(RuntimeException.class,
                () -> service.createWardWithRooms(ward, 1));
        assertEquals("Department not found", ex.getMessage());
    }

    @Test
    void testCreateWardWithRooms_DefaultsClinicalAreaType() {
        Ward ward = new Ward();
        ward.setName("Ward-Gamma");
        ward.setFloor("1");
        ward.setClinicalAreaType(null); // should default to INPATIENT_WARD

        when(wardRepository.findByNameIgnoreCase("Ward-Gamma")).thenReturn(Optional.empty());
        when(wardRepository.save(any(Ward.class))).thenAnswer(inv -> {
            Ward w = inv.getArgument(0);
            w.setId(40L);
            assertEquals("INPATIENT_WARD", w.getClinicalAreaType());
            return w;
        });
        when(wardRepository.findAll()).thenReturn(Collections.emptyList());
        when(bedRepository.findByWardUnit(anyString())).thenReturn(Collections.emptyList());
        when(bedRepository.findByWardId(anyLong())).thenReturn(Collections.emptyList());

        service.createWardWithRooms(ward, 0);
    }

    // ─── getNextRoomNumberForWard ──────────────────────────────────────────────

    @Test
    void testGetNextRoomNumberForWard_WardNotFound_Returns101() {
        when(wardRepository.findAll()).thenReturn(Collections.emptyList());

        int next = service.getNextRoomNumberForWard("Nonexistent Ward");
        assertEquals(101, next);
    }

    @Test
    void testGetNextRoomNumberForWard_NoBedsOnFloor_ReturnsFloorBase() {
        Ward ward = new Ward();
        ward.setId(1L);
        ward.setName("ICU Ward");
        ward.setFloor("3"); // floor 3 → base 300

        when(wardRepository.findAll()).thenReturn(List.of(ward));
        when(bedRepository.findByWardUnit("ICU Ward")).thenReturn(Collections.emptyList());

        int next = service.getNextRoomNumberForWard("ICU Ward");
        assertEquals(301, next);
    }

    @Test
    void testGetNextRoomNumberForWard_ExistingBed_ReturnsMaxPlusOne() {
        Ward ward = new Ward();
        ward.setId(1L);
        ward.setName("Maternity Ward");
        ward.setFloor("1");

        Bed bed1 = new Bed();
        bed1.setBedNumber(103);
        Bed bed2 = new Bed();
        bed2.setBedNumber(107);

        when(wardRepository.findAll()).thenReturn(List.of(ward));
        when(bedRepository.findByWardUnit("Maternity Ward")).thenReturn(List.of(bed1, bed2));

        int next = service.getNextRoomNumberForWard("Maternity Ward");
        assertEquals(108, next);
    }
}
