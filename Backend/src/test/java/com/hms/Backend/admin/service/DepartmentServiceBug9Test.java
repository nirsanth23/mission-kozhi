package com.hms.Backend.admin.service;

import com.hms.Backend.admin.model.Bed;
import com.hms.Backend.admin.model.Department;
import com.hms.Backend.admin.repository.BedRepository;
import com.hms.Backend.admin.repository.DepartmentRepository;
import org.junit.jupiter.api.BeforeEach;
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
    private DepartmentRepository departmentRepository;

    @Mock
    private BedRepository bedRepository;

    @InjectMocks
    private DepartmentService departmentService;

    private Department dept;
    private Bed payload;

    @BeforeEach
    void setUp() {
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
        when(bedRepository.findByDepartmentIdAndBedNumber(20L, 201)).thenReturn(Optional.empty());
        when(bedRepository.save(any(Bed.class))).thenAnswer(i -> i.getArgument(0));

        Bed result = departmentService.createDepartmentRoom(20L, payload);

        assertNotNull(result);
        assertEquals(201, result.getBedNumber());
        verify(bedRepository).save(any(Bed.class));
    }

    @Test
    void createDepartmentRoom_duplicateRoomNumberInSameDepartment_blocked() {
        Bed existingRoom = new Bed();
        existingRoom.setId(5L);
        existingRoom.setBedNumber(201);

        when(departmentRepository.findById(20L)).thenReturn(Optional.of(dept));
        when(bedRepository.findByDepartmentIdAndBedNumber(20L, 201)).thenReturn(Optional.of(existingRoom));

        IllegalArgumentException thrown = assertThrows(IllegalArgumentException.class, () -> {
            departmentService.createDepartmentRoom(20L, payload);
        });

        assertEquals("Room number already exists in this department.", thrown.getMessage());
        verify(bedRepository, never()).save(any(Bed.class));
    }

    @Test
    void createDepartmentRoom_inactiveDuplicate_blocked() {
        Bed inactiveRoom = new Bed();
        inactiveRoom.setId(5L);
        inactiveRoom.setBedNumber(201);
        inactiveRoom.setStatus("Inactive");

        when(departmentRepository.findById(20L)).thenReturn(Optional.of(dept));
        when(bedRepository.findByDepartmentIdAndBedNumber(20L, 201)).thenReturn(Optional.of(inactiveRoom));

        IllegalArgumentException thrown = assertThrows(IllegalArgumentException.class, () -> {
            departmentService.createDepartmentRoom(20L, payload);
        });

        assertEquals("Room number already exists in this department.", thrown.getMessage());
        verify(bedRepository, never()).save(any(Bed.class));
    }

    @Test
    void createDepartmentRoom_sameNumberInAnotherDepartment_allowed() {
        // Assume room 201 exists in Dept 30, we are creating in Dept 20
        when(departmentRepository.findById(20L)).thenReturn(Optional.of(dept));
        when(bedRepository.findByDepartmentIdAndBedNumber(20L, 201)).thenReturn(Optional.empty());
        when(bedRepository.save(any(Bed.class))).thenAnswer(i -> i.getArgument(0));

        Bed result = departmentService.createDepartmentRoom(20L, payload);

        assertNotNull(result);
        assertEquals(201, result.getBedNumber());
        verify(bedRepository).save(any(Bed.class));
    }
}
