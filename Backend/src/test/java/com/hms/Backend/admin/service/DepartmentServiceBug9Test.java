package com.hms.Backend.admin.service;

import com.hms.Backend.admin.model.Bed;
import com.hms.Backend.admin.model.Department;
import com.hms.Backend.admin.repository.BedRepository;
import com.hms.Backend.admin.repository.DepartmentRepository;
import org.junit.jupiter.api.BeforeEach;
import com.hms.Backend.admin.service.PhysicalRoomNumberValidator;
import org.springframework.test.util.ReflectionTestUtils;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class DepartmentServiceBug9Test {
    @Mock
    private PhysicalRoomNumberValidator physicalRoomNumberValidator;

    @Mock
    private DepartmentRepository departmentRepository;

    @Mock
    private BedRepository bedRepository;

    @InjectMocks
    private DepartmentService departmentService;

    private Department dept;
    private Bed payload;

    @BeforeEach
    void setUp() {
        ReflectionTestUtils.setField(departmentService, "physicalRoomNumberValidator", physicalRoomNumberValidator);
        dept = new Department();
        dept.setId(20L);
        dept.setName("Test Dept");
        dept.setType("Service");

        payload = new Bed();
        payload.setBedNumber(201);
    }

    @Test
    void createDepartmentRoom_firstServiceRoomInDepartment_allowed() {
        when(departmentRepository.findById(20L)).thenReturn(Optional.of(dept));
        when(physicalRoomNumberValidator.isRoomNumberAvailable(eq(201), isNull(), isNull())).thenReturn(true);
        when(bedRepository.save(any(Bed.class))).thenAnswer(i -> i.getArgument(0));

        Bed result = departmentService.createDepartmentRoom(20L, payload);

        assertNotNull(result);
        assertEquals(201, result.getBedNumber());
        verify(bedRepository).save(any(Bed.class));
    }

    @Test
    void createDepartmentRoom_duplicateRoomNumberInSameDepartment_blocked() {
        when(departmentRepository.findById(20L)).thenReturn(Optional.of(dept));
        when(physicalRoomNumberValidator.isRoomNumberAvailable(eq(201), isNull(), isNull())).thenReturn(false);

        IllegalArgumentException thrown = assertThrows(IllegalArgumentException.class, () -> {
            departmentService.createDepartmentRoom(20L, payload);
        });

        assertEquals("Room number already exists in the hospital.", thrown.getMessage());
        verify(bedRepository, never()).save(any(Bed.class));
    }

    @Test
    void createDepartmentRoom_inactiveDuplicate_blocked() {
        when(departmentRepository.findById(20L)).thenReturn(Optional.of(dept));
        when(physicalRoomNumberValidator.isRoomNumberAvailable(eq(201), isNull(), isNull())).thenReturn(false);

        IllegalArgumentException thrown = assertThrows(IllegalArgumentException.class, () -> {
            departmentService.createDepartmentRoom(20L, payload);
        });

        assertEquals("Room number already exists in the hospital.", thrown.getMessage());
        verify(bedRepository, never()).save(any(Bed.class));
    }

    @Test
    void createDepartmentRoom_sameNumberInAnotherDepartment_blocked() {
        // Final rule: same room number ANYWHERE in hospital -> blocked.
        when(departmentRepository.findById(20L)).thenReturn(Optional.of(dept));
        when(physicalRoomNumberValidator.isRoomNumberAvailable(eq(201), isNull(), isNull())).thenReturn(false);

        IllegalArgumentException thrown = assertThrows(IllegalArgumentException.class, () -> {
            departmentService.createDepartmentRoom(20L, payload);
        });

        assertEquals("Room number already exists in the hospital.", thrown.getMessage());
        verify(bedRepository, never()).save(any(Bed.class));
    }
}
