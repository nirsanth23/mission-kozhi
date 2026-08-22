package com.hms.Backend.admin.controller;

import com.hms.Backend.admin.model.Bed;
import com.hms.Backend.admin.repository.BedRepository;
import com.hms.Backend.admin.repository.DepartmentRepository;
import com.hms.Backend.admin.repository.WardRepository;
import com.hms.Backend.admin.service.WardService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class BedControllerTest {

    @Mock
    private BedRepository bedRepository;

    @Mock
    private WardService wardService;

    @Mock
    private DepartmentRepository departmentRepository;

    @Mock
    private WardRepository wardRepository;

    @InjectMocks
    private BedController bedController;

    private Bed wardBed;
    private Bed deptBed;

    @BeforeEach
    void setUp() {
        wardBed = new Bed();
        wardBed.setId(1L);
        wardBed.setBedNumber(101);
        wardBed.setWardId(10L);

        deptBed = new Bed();
        deptBed.setId(2L);
        deptBed.setBedNumber(201);
        deptBed.setDepartmentId(20L);
    }

    @Test
    void createBed_firstRoomInWard_allowed() {
        when(bedRepository.findByWardIdAndBedNumber(10L, 101)).thenReturn(Optional.empty());
        when(bedRepository.save(any(Bed.class))).thenReturn(wardBed);

        ResponseEntity<?> response = bedController.createBed(wardBed);

        assertEquals(HttpStatus.OK, response.getStatusCode());
        verify(bedRepository).save(wardBed);
    }

    @Test
    void createBed_duplicateNumberInSameWard_blocked() {
        when(bedRepository.findByWardIdAndBedNumber(10L, 101)).thenReturn(Optional.of(wardBed));

        ResponseEntity<?> response = bedController.createBed(wardBed);

        assertEquals(HttpStatus.BAD_REQUEST, response.getStatusCode());
        verify(bedRepository, never()).save(any(Bed.class));
    }

    @Test
    void createBed_duplicateNumberInSameDepartment_blocked() {
        when(bedRepository.findByDepartmentIdAndBedNumber(20L, 201)).thenReturn(Optional.of(deptBed));

        ResponseEntity<?> response = bedController.createBed(deptBed);

        assertEquals(HttpStatus.BAD_REQUEST, response.getStatusCode());
        verify(bedRepository, never()).save(any(Bed.class));
    }

    @Test
    void createBed_inactiveRoomWithSameNumber_blocked() {
        Bed inactiveBed = new Bed();
        inactiveBed.setId(3L);
        inactiveBed.setBedNumber(101);
        inactiveBed.setWardId(10L);
        inactiveBed.setStatus("Inactive");

        when(bedRepository.findByWardIdAndBedNumber(10L, 101)).thenReturn(Optional.of(inactiveBed));

        ResponseEntity<?> response = bedController.createBed(wardBed);

        assertEquals(HttpStatus.BAD_REQUEST, response.getStatusCode());
        verify(bedRepository, never()).save(any(Bed.class));
    }

    @Test
    void updateBed_editSameRecordUnchangedNumber_allowed() {
        Bed updateDetails = new Bed();
        updateDetails.setBedNumber(101);
        updateDetails.setWardId(10L);
        updateDetails.setStatus("Occupied");

        when(bedRepository.findById(1L)).thenReturn(Optional.of(wardBed));
        when(bedRepository.save(any(Bed.class))).thenReturn(wardBed);

        ResponseEntity<?> response = bedController.updateBed(1L, updateDetails);

        assertEquals(HttpStatus.OK, response.getStatusCode());
        verify(bedRepository).save(wardBed);
        verify(bedRepository, never()).findByWardIdAndBedNumber(anyLong(), anyInt());
    }

    @Test
    void updateBed_editToAnotherRoomsNumber_blocked() {
        Bed updateDetails = new Bed();
        updateDetails.setBedNumber(102);
        updateDetails.setWardId(10L);

        Bed existingOtherBed = new Bed();
        existingOtherBed.setId(5L);
        existingOtherBed.setBedNumber(102);
        existingOtherBed.setWardId(10L);

        when(bedRepository.findById(1L)).thenReturn(Optional.of(wardBed));
        when(bedRepository.findByWardIdAndBedNumber(10L, 102)).thenReturn(Optional.of(existingOtherBed));

        ResponseEntity<?> response = bedController.updateBed(1L, updateDetails);

        assertEquals(HttpStatus.BAD_REQUEST, response.getStatusCode());
        verify(bedRepository, never()).save(any(Bed.class));
    }
}
