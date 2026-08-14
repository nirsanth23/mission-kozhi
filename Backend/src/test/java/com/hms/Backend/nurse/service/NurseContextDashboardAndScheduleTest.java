package com.hms.Backend.nurse.service;

import com.hms.Backend.admin.model.*;
import com.hms.Backend.admin.repository.*;
import com.hms.Backend.nurse.dto.NurseContextDto;
import com.hms.Backend.nurse.model.NurseNotification;
import com.hms.Backend.nurse.repository.NurseNotificationRepository;
import com.hms.Backend.nurse.repository.NurseVitalsRepository;
import com.hms.Backend.receptionist.repository.InpatientRepository;
import com.hms.Backend.receptionist.repository.PatientAppointmentRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;

import java.time.LocalDate;
import java.util.*;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class NurseContextDashboardAndScheduleTest {

    @InjectMocks private NurseContextService nurseContextService;
    @InjectMocks private NurseDashboardService nurseDashboardService;
    @InjectMocks private NurseScheduleService nurseScheduleService;
    @InjectMocks private NurseProfileService nurseProfileService;

    @Mock private NurseRepository nurseRepository;
    @Mock private WardRepository wardRepository;
    @Mock private DepartmentRepository departmentRepository;
    @Mock private NurseRoomAssignmentRepository nurseRoomAssignmentRepository;
    @Mock private OutpatientRoomAssignmentRepository outpatientRoomAssignmentRepository;
    @Mock private AdminDutyShiftAssignmentRepository dutyShiftAssignmentRepository;

    @Mock private InpatientRepository inpatientRepository;
    @Mock private BedRepository bedRepository;
    @Mock private NurseVitalsRepository nurseVitalsRepository;
    @Mock private NurseNotificationRepository nurseNotificationRepository;
    @Mock private PatientAppointmentRepository patientAppointmentRepository;

    @Test
    void testNurseContextService_GetContext_MissingNurseId_ThrowsException() {
        RuntimeException ex = assertThrows(RuntimeException.class, () -> {
            nurseContextService.getContextForNurse("");
        });
        assertEquals("Nurse ID is required to fetch context.", ex.getMessage());
    }

    @Test
    void testNurseContextService_GetContext_NurseNotFound_ThrowsException() {
        when(nurseRepository.findByNurseId("NUR999")).thenReturn(Optional.empty());

        RuntimeException ex = assertThrows(RuntimeException.class, () -> {
            nurseContextService.getContextForNurse("NUR999");
        });
        assertEquals("Nurse not found for ID: NUR999", ex.getMessage());
    }

    @Test
    void testNurseContextService_GetContext_Success() {
        Nurse nurse = new Nurse();
        nurse.setNurseId("NUR100");
        nurse.setName("Jane Doe");
        nurse.setNurseCategory("HEAD_NURSE");
        nurse.setWardNumber("WARD_A");

        Ward ward = new Ward();
        ward.setId(10L);
        ward.setWardCode("WARD_A");

        when(nurseRepository.findByNurseId("NUR100")).thenReturn(Optional.of(nurse));
        when(wardRepository.findByWardCode("WARD_A")).thenReturn(Optional.of(ward));
        when(dutyShiftAssignmentRepository.findByDutyDate(any(LocalDate.class))).thenReturn(Collections.emptyList());

        NurseContextDto result = nurseContextService.getContextForNurse("NUR100");

        assertNotNull(result);
        assertEquals("Jane Doe", result.getNurseName());
        assertEquals("HEAD_NURSE", result.getAssignmentType());
        assertEquals(10L, result.getAssignedWardId());
    }

    @Test
    void testNurseDashboardService_GetStats_IdleNurse() {
        when(nurseRoomAssignmentRepository.findByNurseIdOnDate(eq("NUR100"), any(LocalDate.class)))
                .thenReturn(Collections.emptyList());
        when(outpatientRoomAssignmentRepository.findByNurseIdAndAssignmentDate(eq("NUR100"), any(LocalDate.class)))
                .thenReturn(Collections.emptyList());

        Map<String, Object> stats = nurseDashboardService.getDashboardStats("NUR100");

        assertNotNull(stats);
        assertEquals("IDLE_NURSE", stats.get("role"));
        assertEquals(0, stats.get("myAssignedPatients"));
    }

    @Test
    void testNurseScheduleService_GetTodaySchedule_DeduplicatesInpatient() {
        NurseRoomAssignment r1 = new NurseRoomAssignment();
        r1.setId(1L);
        r1.setRoomNumber("RM-101");
        r1.setShiftLabel("Day");

        NurseRoomAssignment r2 = new NurseRoomAssignment();
        r2.setId(2L); // Duplicates r1 (same room and shift) but higher ID
        r2.setRoomNumber("RM-101");
        r2.setShiftLabel("Day");

        List<NurseRoomAssignment> raw = Arrays.asList(r1, r2);

        when(nurseRoomAssignmentRepository.findByNurseIdAndAssignmentDate(eq("NUR100"), any(LocalDate.class)))
                .thenReturn(raw);
        when(outpatientRoomAssignmentRepository.findByNurseIdAndAssignmentDate(eq("NUR100"), any(LocalDate.class)))
                .thenReturn(Collections.emptyList());

        Map<String, Object> result = nurseScheduleService.getTodaySchedule("NUR100");

        assertNotNull(result);
        List<NurseRoomAssignment> inpatient = (List<NurseRoomAssignment>) result.get("inpatient");
        assertEquals(1, inpatient.size()); // Should be deduplicated to 1
        assertEquals(2L, inpatient.get(0).getId()); // Should keep the latest assignment
    }

    @Test
    void testNurseProfileService_FallbackMockNurse() {
        Authentication auth = mock(Authentication.class);
        when(auth.getName()).thenReturn("anonymousUser");
        SecurityContext context = mock(SecurityContext.class);
        when(context.getAuthentication()).thenReturn(auth);
        SecurityContextHolder.setContext(context);

        when(nurseRepository.findAll()).thenReturn(Collections.emptyList());

        Nurse nurse = nurseProfileService.getCurrentNurse();

        assertNotNull(nurse);
        assertEquals("HMS-NUR-DEMO", nurse.getNurseId());
        assertEquals("Nurse (Demo)", nurse.getName());
    }
}
