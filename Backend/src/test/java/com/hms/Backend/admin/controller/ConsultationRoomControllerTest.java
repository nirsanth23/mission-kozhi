package com.hms.Backend.admin.controller;

import com.hms.Backend.admin.model.ConsultationRoom;
import com.hms.Backend.admin.repository.ConsultationRoomRepository;
import com.hms.Backend.admin.repository.DepartmentRepository;
import com.hms.Backend.admin.repository.DoctorDutyConsultationRepository;
import com.hms.Backend.admin.service.PhysicalRoomNumberValidator;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class ConsultationRoomControllerTest {

    @Mock
    private ConsultationRoomRepository consultationRoomRepository;

    @Mock
    private DepartmentRepository departmentRepository;
    
    @Mock
    private DoctorDutyConsultationRepository doctorDutyConsultationRepository;

    @Mock
    private PhysicalRoomNumberValidator physicalRoomNumberValidator;

    @InjectMocks
    private ConsultationRoomController consultationRoomController;

    private Map<String, String> payload;

    @BeforeEach
    void setUp() {
        ReflectionTestUtils.setField(consultationRoomController, "physicalRoomNumberValidator", physicalRoomNumberValidator);
        payload = Map.of("roomNumber", "105");
    }

    @Test
    void createRoom_unusedGlobalNumber_allowed() {
        when(physicalRoomNumberValidator.isRoomNumberAvailable("105", null, null)).thenReturn(true);
        ConsultationRoom room = new ConsultationRoom();
        room.setRoomNumber("105");
        when(consultationRoomRepository.save(any(ConsultationRoom.class))).thenReturn(room);

        ResponseEntity<?> response = consultationRoomController.createRoom(payload);

        assertEquals(HttpStatus.OK, response.getStatusCode());
        verify(consultationRoomRepository).save(any(ConsultationRoom.class));
    }

    @Test
    void createRoom_existingBedNumber_blocked() {
        when(physicalRoomNumberValidator.isRoomNumberAvailable("105", null, null)).thenReturn(false);

        ResponseEntity<?> response = consultationRoomController.createRoom(payload);

        assertEquals(HttpStatus.BAD_REQUEST, response.getStatusCode());
        verify(consultationRoomRepository, never()).save(any(ConsultationRoom.class));
    }
}
