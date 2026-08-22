package com.hms.Backend.admin.controller;

import com.hms.Backend.admin.model.Bed;
import com.hms.Backend.admin.model.Ward;
import com.hms.Backend.admin.repository.BedRepository;
import com.hms.Backend.admin.repository.DepartmentRepository;
import com.hms.Backend.admin.repository.WardRepository;
import com.hms.Backend.admin.service.WardService;
import org.junit.jupiter.api.BeforeEach;
import com.hms.Backend.admin.service.PhysicalRoomNumberValidator;
import org.springframework.test.util.ReflectionTestUtils;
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
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class WardControllerTest {

    @Mock
    private PhysicalRoomNumberValidator physicalRoomNumberValidator;

    @Mock
    private WardRepository wardRepository;

    @Mock
    private BedRepository bedRepository;

    @Mock
    private WardService wardService;

    @Mock
    private DepartmentRepository departmentRepository;

    @InjectMocks
    private WardController wardController;

    private Ward ward;
    private Bed room;

    @BeforeEach
    void setUp() {
        ReflectionTestUtils.setField(wardController, "physicalRoomNumberValidator", physicalRoomNumberValidator);
        ReflectionTestUtils.setField(wardController, "bedRepository", bedRepository);
        ReflectionTestUtils.setField(wardController, "wardRepository", wardRepository);
        ReflectionTestUtils.setField(wardController, "wardService", wardService);
        ReflectionTestUtils.setField(wardController, "departmentRepository", departmentRepository);
        
        ward = new Ward();
        ward.setId(10L);
        ward.setName("Test Ward");
        ward.setCapacity(5);

        room = new Bed();
        room.setId(1L);
        room.setBedNumber(101);
    }

    @Test
    void createRoomInWard_firstRoomNumber_allowed() {
        lenient().when(wardRepository.findById(10L)).thenReturn(Optional.of(ward));
        lenient().when(physicalRoomNumberValidator.isRoomNumberAvailable(eq(101), isNull(), isNull())).thenReturn(true);
        lenient().when(bedRepository.save(any(Bed.class))).thenReturn(room);

        ResponseEntity<?> response = wardController.createRoomInWard(10L, room);

        assertEquals(HttpStatus.OK, response.getStatusCode());
        verify(bedRepository).save(any(Bed.class));
    }

    @Test
    void createRoomInWard_duplicateRoomNumberInSameWard_blocked() {
        lenient().when(wardRepository.findById(10L)).thenReturn(Optional.of(ward));
        lenient().when(physicalRoomNumberValidator.isRoomNumberAvailable(eq(101), isNull(), isNull())).thenReturn(false);

        ResponseEntity<?> response = wardController.createRoomInWard(10L, room);

        assertEquals(HttpStatus.BAD_REQUEST, response.getStatusCode());
        verify(bedRepository, never()).save(any(Bed.class));
    }

    @Test
    void createRoomInWard_inactiveDuplicateInSameWard_blocked() {
        lenient().when(wardRepository.findById(10L)).thenReturn(Optional.of(ward));
        lenient().when(physicalRoomNumberValidator.isRoomNumberAvailable(eq(101), isNull(), isNull())).thenReturn(false);

        ResponseEntity<?> response = wardController.createRoomInWard(10L, room);

        assertEquals(HttpStatus.BAD_REQUEST, response.getStatusCode());
        verify(bedRepository, never()).save(any(Bed.class));
    }

    @Test
    void createRoomInWard_sameNumberInDifferentWard_blocked() {
        lenient().when(wardRepository.findById(10L)).thenReturn(Optional.of(ward));
        lenient().when(physicalRoomNumberValidator.isRoomNumberAvailable(eq(101), isNull(), isNull())).thenReturn(false);

        ResponseEntity<?> response = wardController.createRoomInWard(10L, room);

        assertEquals(HttpStatus.BAD_REQUEST, response.getStatusCode());
        verify(bedRepository, never()).save(any(Bed.class));
    }

    @Test
    void updateRoom_editSameRoomUnchanged_allowed() {
        Bed updateDetails = new Bed();
        updateDetails.setBedNumber(101);
        updateDetails.setStatus("Occupied");

        lenient().when(bedRepository.findById(1L)).thenReturn(Optional.of(room));
        lenient().when(physicalRoomNumberValidator.isRoomNumberAvailable(eq(101), eq(1L), isNull())).thenReturn(true);
        lenient().when(bedRepository.save(any(Bed.class))).thenReturn(room);

        ResponseEntity<?> response = wardController.updateRoom(10L, 1L, updateDetails);

        assertEquals(HttpStatus.OK, response.getStatusCode());
        verify(bedRepository).save(room);
    }

    @Test
    void updateRoom_editCollision_blocked() {
        Bed updateDetails = new Bed();
        updateDetails.setBedNumber(102);

        lenient().when(bedRepository.findById(1L)).thenReturn(Optional.of(room));
        lenient().when(physicalRoomNumberValidator.isRoomNumberAvailable(eq(102), eq(1L), isNull())).thenReturn(false);

        ResponseEntity<?> response = wardController.updateRoom(10L, 1L, updateDetails);

        assertEquals(HttpStatus.BAD_REQUEST, response.getStatusCode());
        verify(bedRepository, never()).save(any(Bed.class));
    }
}
