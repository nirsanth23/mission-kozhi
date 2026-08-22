package com.hms.Backend.admin.controller;

import com.hms.Backend.admin.model.Bed;
import com.hms.Backend.admin.repository.BedRepository;
import com.hms.Backend.admin.repository.DepartmentRepository;
import com.hms.Backend.admin.repository.WardRepository;
import com.hms.Backend.admin.service.PhysicalRoomNumberValidator;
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
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.*;
import org.springframework.test.util.ReflectionTestUtils;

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

    @Mock
    private PhysicalRoomNumberValidator physicalRoomNumberValidator;

    @InjectMocks
    private BedController bedController;

    private Bed wardBed;

    @BeforeEach
    void setUp() {
        ReflectionTestUtils.setField(bedController, "physicalRoomNumberValidator", physicalRoomNumberValidator);
        wardBed = new Bed();
        wardBed.setId(1L);
        wardBed.setBedNumber(105);
        wardBed.setWardId(10L);
    }

    @Test
    void createBed_firstRoomInHospital_allowed() {
        when(physicalRoomNumberValidator.isRoomNumberAvailable(105, null, null)).thenReturn(true);
        when(bedRepository.save(any(Bed.class))).thenReturn(wardBed);

        ResponseEntity<?> response = bedController.createBed(wardBed);

        assertEquals(HttpStatus.OK, response.getStatusCode());
        verify(bedRepository).save(wardBed);
    }

    @Test
    void createBed_duplicateNumberInHospital_blocked() {
        // Expected behavior: Ward A Room 105 exists, Ward B Room 105 -> BLOCKED.
        when(physicalRoomNumberValidator.isRoomNumberAvailable(105, null, null)).thenReturn(false);

        ResponseEntity<?> response = bedController.createBed(wardBed);

        assertEquals(HttpStatus.BAD_REQUEST, response.getStatusCode());
        verify(bedRepository, never()).save(any(Bed.class));
    }

    @Test
    void updateBed_editSameRecordUnchangedNumber_allowed() {
        Bed updateDetails = new Bed();
        updateDetails.setBedNumber(105);
        updateDetails.setWardId(10L);
        updateDetails.setStatus("Occupied");

        when(bedRepository.findById(1L)).thenReturn(Optional.of(wardBed));
        when(physicalRoomNumberValidator.isRoomNumberAvailable(105, 1L, null)).thenReturn(true);
        when(bedRepository.save(any(Bed.class))).thenReturn(wardBed);

        ResponseEntity<?> response = bedController.updateBed(1L, updateDetails);

        assertEquals(HttpStatus.OK, response.getStatusCode());
        verify(bedRepository).save(wardBed);
    }

    @Test
    void updateBed_editToAnotherRoomsNumber_blocked() {
        Bed updateDetails = new Bed();
        updateDetails.setBedNumber(106);
        updateDetails.setWardId(10L);

        when(bedRepository.findById(1L)).thenReturn(Optional.of(wardBed));
        when(physicalRoomNumberValidator.isRoomNumberAvailable(106, 1L, null)).thenReturn(false);

        ResponseEntity<?> response = bedController.updateBed(1L, updateDetails);

        assertEquals(HttpStatus.BAD_REQUEST, response.getStatusCode());
        verify(bedRepository, never()).save(any(Bed.class));
    }

    @Test
    public void testCreateServiceRoom_InvalidFloorPrefix_ReturnsBadRequest() {
        Bed bed = new Bed();
        bed.setRoomCategory("SERVICE");
        bed.setFloor("2");
        bed.setBedNumber(105);

        ResponseEntity<?> response = bedController.createBed(bed);

        assertEquals(HttpStatus.BAD_REQUEST, response.getStatusCode());
        // Verify it was rejected before physicalRoomNumberValidator is even called (or assuming it returns true but our custom validation rejects it)
    }

    @Test
    public void testCreateServiceRoom_ValidFloorPrefix_Success() {
        Bed bed = new Bed();
        bed.setRoomCategory("SERVICE");
        bed.setFloor("2");
        bed.setBedNumber(205);

        when(physicalRoomNumberValidator.isRoomNumberAvailable(205, null, null)).thenReturn(true);
        when(bedRepository.save(any(Bed.class))).thenReturn(bed);

        ResponseEntity<?> response = bedController.createBed(bed);

        assertEquals(HttpStatus.OK, response.getStatusCode());
        verify(bedRepository, times(1)).save(bed);
    }
}
