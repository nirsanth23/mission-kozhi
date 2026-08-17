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
    @Mock private com.hms.Backend.login.repository.UserRepository userRepository;
    @Mock private com.hms.Backend.nurse.util.HospitalClockProvider clockProvider;

    @org.junit.jupiter.api.BeforeEach
    void setupMockInjection() throws Exception {
        java.lang.reflect.Field field = NurseDashboardService.class.getDeclaredField("nurseContextService");
        field.setAccessible(true);
        field.set(nurseDashboardService, nurseContextService);
    }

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

        when(nurseRepository.findByNurseId("NUR100")).thenReturn(Optional.of(nurse));
        when(clockProvider.getClock()).thenReturn(java.time.Clock.system(java.time.ZoneId.of("Asia/Colombo")));
        when(dutyShiftAssignmentRepository.findByDutyDate(any(LocalDate.class))).thenReturn(Collections.emptyList());

        NurseContextDto result = nurseContextService.getContextForNurse("NUR100");

        assertNotNull(result);
        assertEquals("Jane Doe", result.getNurseName());
        assertEquals("HEAD_NURSE", result.getAssignmentType());
    }

    @Test
    void testNurseDashboardService_GetStats_IdleNurse() {
        com.hms.Backend.admin.model.Nurse nurse = new com.hms.Backend.admin.model.Nurse();
        when(nurseRepository.findByNurseId(eq("NUR100"))).thenReturn(java.util.Optional.of(nurse));
        when(clockProvider.getClock()).thenReturn(java.time.Clock.systemDefaultZone());

        Map<String, Object> stats = nurseDashboardService.getDashboardStats("NUR100");

        assertNotNull(stats);
        assertEquals("STAFF_NURSE", stats.get("role"));
        assertNull(stats.get("patientsInWard"));
    }

    @Test
    void testNurseScheduleService_GetTodaySchedule_ReturnsMappedAssignments() {
        AdminDutyShiftAssignment a1 = new AdminDutyShiftAssignment();
        a1.setId(1L);
        a1.setStaffId("NUR100");
        
        AdminDutyShiftAssignment a2 = new AdminDutyShiftAssignment();
        a2.setId(2L);
        a2.setStaffId("NUR100");

        List<AdminDutyShiftAssignment> raw = Arrays.asList(a1, a2);

        when(dutyShiftAssignmentRepository.findByStaffIdAndDutyDate(eq("NUR100"), any(LocalDate.class)))
                .thenReturn(raw);
        when(outpatientRoomAssignmentRepository.findByNurseIdAndAssignmentDate(eq("NUR100"), any(LocalDate.class)))
                .thenReturn(Collections.emptyList());
        // Wait, userRepository is in nurseScheduleService. I should mock it.
        // Actually, nurseScheduleService in NurseContextDashboardAndScheduleTest doesn't mock UserRepository, so userOpt will just be empty.
        
        Map<String, Object> result = nurseScheduleService.getTodaySchedule("NUR100");

        assertNotNull(result);
        List<NurseRoomAssignment> inpatient = (List<NurseRoomAssignment>) result.get("inpatient");
        assertEquals(2, inpatient.size());
        assertEquals(1L, inpatient.get(0).getId());
        assertEquals(2L, inpatient.get(1).getId());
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
