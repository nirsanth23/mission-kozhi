package com.hms.Backend.admin.service;

import com.hms.Backend.admin.model.Bed;
import com.hms.Backend.admin.model.Department;
import com.hms.Backend.admin.model.Surgery;
import com.hms.Backend.admin.model.DoctorDutyOpd;
import com.hms.Backend.admin.model.ConsultationRoom;
import com.hms.Backend.admin.model.DoctorDutyConsultation;
import com.hms.Backend.doctor.model.DressingRequest;
import com.hms.Backend.admin.repository.BedRepository;
import com.hms.Backend.admin.repository.ConsultationRoomRepository;
import com.hms.Backend.admin.repository.DepartmentRepository;
import com.hms.Backend.admin.repository.DoctorDutyConsultationRepository;
import com.hms.Backend.admin.repository.DoctorDutyOpdRepository;
import com.hms.Backend.admin.repository.SurgeryRepository;
import com.hms.Backend.admin.repository.WardRepository;
import com.hms.Backend.doctor.repository.DressingRequestRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.Arrays;
import java.util.Collections;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class DepartmentServiceTest {

    @Mock private com.hms.Backend.admin.service.PhysicalRoomNumberValidator physicalRoomNumberValidator;

    @org.junit.jupiter.api.BeforeEach
    void setUpValidator() {
        org.springframework.test.util.ReflectionTestUtils.setField(departmentService, "physicalRoomNumberValidator", physicalRoomNumberValidator);
        lenient().when(physicalRoomNumberValidator.isRoomNumberAvailable(anyInt(), any(), any())).thenReturn(true);
    }

    @Mock
    private DepartmentRepository departmentRepository;
    @Mock
    private BedRepository bedRepository;
    @Mock
    private WardRepository wardRepository;
    @Mock
    private SurgeryRepository surgeryRepository;
    @Mock
    private DressingRequestRepository dressingRequestRepository;
    @Mock
    private DoctorDutyOpdRepository doctorDutyOpdRepository;
    @Mock
    private DoctorDutyConsultationRepository doctorDutyConsultationRepository;
    @Mock
    private ConsultationRoomRepository consultationRoomRepository;

    @InjectMocks
    private DepartmentService departmentService;

    private Department otDepartment;
    private Bed otRoom;

    @BeforeEach
    void setUp() {
        otDepartment = new Department();
        otDepartment.setId(1L);
        otDepartment.setName("Operation Theatre");
        otDepartment.setType("Operation Theatre");

        otRoom = new Bed();
        otRoom.setBedNumber(112);
        otRoom.setWardUnit("Room 112");
        otRoom.setDepartmentId(1L);
    }

    @Test
    void testOtDepartmentDeactivation_BlockedByScheduledSurgery() {
        when(departmentRepository.findById(1L)).thenReturn(Optional.of(otDepartment));
        when(bedRepository.findByDepartmentId(1L)).thenReturn(Collections.singletonList(otRoom));
        
        Surgery s = new Surgery();
        s.setStatus("Scheduled");
        when(surgeryRepository.findByOtRoom("Room 112")).thenReturn(Collections.singletonList(s));

        ResponseStatusException ex = assertThrows(ResponseStatusException.class, () -> {
            departmentService.updateStatus(1L, "Inactive");
        });
        
        assertTrue(ex.getReason().contains("has an active or upcoming surgery"));
        verify(departmentRepository, never()).save(any(Department.class));
    }

    @Test
    void testOtDepartmentDeactivation_AllowedWithCompletedSurgery() {
        when(departmentRepository.findById(1L)).thenReturn(Optional.of(otDepartment));
        when(bedRepository.findByDepartmentId(1L)).thenReturn(Collections.singletonList(otRoom));
        
        Surgery s = new Surgery();
        s.setStatus("Completed");
        when(surgeryRepository.findByOtRoom("Room 112")).thenReturn(Collections.singletonList(s));
        when(departmentRepository.save(any(Department.class))).thenReturn(otDepartment);

        Department updated = departmentService.updateStatus(1L, "Inactive");
        
        assertEquals("Inactive", updated.getStatus());
        verify(departmentRepository).save(otDepartment);
    }

    @Test
    void testOtDepartmentReactivation() {
        otDepartment.setStatus("inactive");
        when(departmentRepository.findById(1L)).thenReturn(Optional.of(otDepartment));
        when(departmentRepository.save(any(Department.class))).thenReturn(otDepartment);

        Department updated = departmentService.updateStatus(1L, "Active");
        
        assertEquals("Active", updated.getStatus());
        verify(departmentRepository).save(otDepartment);
        // Ensure no validation logic is called for reactivation
        verify(bedRepository, never()).findByDepartmentId(anyLong());
    }

    @Test
    void testDressingDepartmentDeactivation_BlockedByActiveRequest() {
        Department dressingDept = new Department();
        dressingDept.setId(2L);
        dressingDept.setType("Dressing Room");

        when(departmentRepository.findById(2L)).thenReturn(Optional.of(dressingDept));
        when(bedRepository.findByDepartmentId(2L)).thenReturn(Collections.singletonList(otRoom));
        
        DressingRequest req = new DressingRequest();
        req.setStatus("Pending");
        when(dressingRequestRepository.findOutpatientRequestsByRoomAndStatuses(anyString(), anyList()))
                .thenReturn(Collections.singletonList(req));

        ResponseStatusException ex = assertThrows(ResponseStatusException.class, () -> {
            departmentService.updateStatus(2L, "Inactive");
        });
        
        assertTrue(ex.getReason().contains("has an active operational dependency"));
    }

    @Test
    void testOpdDepartmentDeactivation_BlockedByActiveAssignment() {
        Department opdDept = new Department();
        opdDept.setId(3L);
        opdDept.setType("OPD Room");

        when(departmentRepository.findById(3L)).thenReturn(Optional.of(opdDept));
        when(bedRepository.findByDepartmentId(3L)).thenReturn(Collections.singletonList(otRoom));
        
        DoctorDutyOpd duty = new DoctorDutyOpd();
        duty.setUnitName("Room 112");
        duty.setDutyDate(LocalDate.now().plusDays(1).format(DateTimeFormatter.ofPattern("yyyy-MM-dd")));
        
        when(doctorDutyOpdRepository.findAll()).thenReturn(Collections.singletonList(duty));

        ResponseStatusException ex = assertThrows(ResponseStatusException.class, () -> {
            departmentService.updateStatus(3L, "Inactive");
        });
        
        assertTrue(ex.getReason().contains("has a current or upcoming operational assignment"));
    }

    @Test
    void testConsultationDepartmentDeactivation_BlockedByActiveAssignment() {
        Department consDept = new Department();
        consDept.setId(4L);
        consDept.setType("Consultation");

        ConsultationRoom cRoom = new ConsultationRoom();
        cRoom.setRoomNumber("Room 112");
        
        when(departmentRepository.findById(4L)).thenReturn(Optional.of(consDept));
        when(consultationRoomRepository.findByDepartmentId(4L)).thenReturn(Collections.singletonList(cRoom));
        
        DoctorDutyConsultation duty = new DoctorDutyConsultation();
        duty.setAssignedRoom("Room 112");
        
        when(doctorDutyConsultationRepository.findAll()).thenReturn(Collections.singletonList(duty));

        ResponseStatusException ex = assertThrows(ResponseStatusException.class, () -> {
            departmentService.updateStatus(4L, "Inactive");
        });
        
        assertTrue(ex.getReason().contains("has a current or upcoming clinical assignment"));
    }
}





