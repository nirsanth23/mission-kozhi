package com.hms.Backend.nurse.service;

import com.hms.Backend.admin.model.*;
import com.hms.Backend.admin.repository.NurseRepository;
import com.hms.Backend.admin.repository.WardRepository;
import com.hms.Backend.admin.repository.AdminDutyShiftAssignmentRepository;
import com.hms.Backend.nurse.dto.NurseContextDto;
import com.hms.Backend.nurse.util.HospitalClockProvider;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.MockitoAnnotations;

import java.time.*;
import java.util.*;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

class NurseContextServiceTimeBoundaryTest {

    @Mock
    private NurseRepository nurseRepository;

    @Mock
    private WardRepository wardRepository;

    @Mock
    private AdminDutyShiftAssignmentRepository dutyShiftAssignmentRepository;

    @Mock
    private HospitalClockProvider clockProvider;

    @InjectMocks
    private NurseContextService nurseContextService;

    private Nurse nurse;
    private LocalDate mockToday = LocalDate.of(2026, 8, 17);
    private LocalDate mockYesterday = LocalDate.of(2026, 8, 16);

    @BeforeEach
    void setUp() {
        MockitoAnnotations.openMocks(this);
        nurse = new Nurse();
        nurse.setNurseId("N101");
        nurse.setName("Test Nurse");
        nurse.setNurseCategory("STAFF_NURSE");
        when(nurseRepository.findByNurseId("N101")).thenReturn(Optional.of(nurse));
    }

    private void setMockTime(String time) {
        LocalTime localTime = LocalTime.parse(time, java.time.format.DateTimeFormatter.ofPattern("HH:mm"));
        LocalDateTime now = LocalDateTime.of(mockToday, localTime);
        Clock fixedClock = Clock.fixed(now.atZone(ZoneId.of("Asia/Colombo")).toInstant(), ZoneId.of("Asia/Colombo"));
        when(clockProvider.getClock()).thenReturn(fixedClock);
    }

    private AdminDutyShiftAssignment createAssignment(String start, String end, LocalDate date, String staffType, String mainCategory, String opdType) {
        AdminDutyScheduleWeek week = new AdminDutyScheduleWeek();
        week.setStaffType(staffType);
        week.setMainCategory(mainCategory);
        week.setOpdType(opdType);

        AdminDutyScheduleUnit unit = new AdminDutyScheduleUnit();
        unit.setUnitName("Test Unit");
        unit.setScheduleWeek(week);

        AdminDutyScheduleShift shift = new AdminDutyScheduleShift();
        shift.setId(1L);
        shift.setShiftLabel("Shift");
        shift.setStartTime(start);
        shift.setEndTime(end);
        shift.setUnit(unit);

        AdminDutyShiftAssignment a = new AdminDutyShiftAssignment();
        a.setStaffId("N101");
        a.setDutyDate(date);
        a.setShift(shift);
        return a;
    }

    @Test
    void testSameDayIntervalBoundaries() {
        // Shift is 08:00 AM - 04:00 PM today
        when(dutyShiftAssignmentRepository.findByDutyDate(mockToday))
                .thenReturn(List.of(createAssignment("08:00 AM", "04:00 PM", mockToday, "Nurses", "", "")));
        when(dutyShiftAssignmentRepository.findByDutyDate(mockYesterday)).thenReturn(Collections.emptyList());

        // before start
        setMockTime("07:59");
        assertEquals("NO_ACTIVE_DUTY", nurseContextService.getContextForNurse("N101").getDutyContextStatus());

        // exact start
        setMockTime("08:00");
        assertEquals("ACTIVE", nurseContextService.getContextForNurse("N101").getDutyContextStatus());

        // during shift
        setMockTime("12:00");
        assertEquals("ACTIVE", nurseContextService.getContextForNurse("N101").getDutyContextStatus());

        // exact end
        setMockTime("16:00");
        assertEquals("NO_ACTIVE_DUTY", nurseContextService.getContextForNurse("N101").getDutyContextStatus());

        // after end
        setMockTime("16:01");
        assertEquals("NO_ACTIVE_DUTY", nurseContextService.getContextForNurse("N101").getDutyContextStatus());
    }

    @Test
    void testOvernightIntervalBoundaries() {
        // Shift is 08:00 PM - 08:00 AM started yesterday
        when(dutyShiftAssignmentRepository.findByDutyDate(mockToday)).thenReturn(Collections.emptyList());
        when(dutyShiftAssignmentRepository.findByDutyDate(mockYesterday))
                .thenReturn(List.of(createAssignment("08:00 PM", "08:00 AM", mockYesterday, "Nurses", "", "")));

        // before midnight
        setMockTime("22:00"); // 10 PM today, but the shift was yesterday so 10 PM yesterday is already passed. Wait!
        // To test "before midnight" (yesterday), we would need mockToday to be yesterday.
        // Let's test "after midnight" (today) which uses yesterday's assignment.
        setMockTime("00:00");
        assertEquals("ACTIVE", nurseContextService.getContextForNurse("N101").getDutyContextStatus());

        setMockTime("07:59");
        assertEquals("ACTIVE", nurseContextService.getContextForNurse("N101").getDutyContextStatus());

        // exact end
        setMockTime("08:00");
        assertEquals("NO_ACTIVE_DUTY", nurseContextService.getContextForNurse("N101").getDutyContextStatus());
    }

    @Test
    void testFutureAndCompletedOnlyAssignments() {
        // Future only (shift later today)
        when(dutyShiftAssignmentRepository.findByDutyDate(mockToday))
                .thenReturn(List.of(createAssignment("08:00 PM", "11:00 PM", mockToday, "Nurses", "", "")));
        when(dutyShiftAssignmentRepository.findByDutyDate(mockYesterday)).thenReturn(Collections.emptyList());
        setMockTime("12:00");
        assertEquals("NO_ACTIVE_DUTY", nurseContextService.getContextForNurse("N101").getDutyContextStatus());

        // Completed only (shift ended)
        when(dutyShiftAssignmentRepository.findByDutyDate(mockToday))
                .thenReturn(List.of(createAssignment("08:00 AM", "11:00 AM", mockToday, "Nurses", "", "")));
        setMockTime("12:00");
        assertEquals("NO_ACTIVE_DUTY", nurseContextService.getContextForNurse("N101").getDutyContextStatus());
    }

    @Test
    void testMalformedShift() {
        setMockTime("10:30");
        when(dutyShiftAssignmentRepository.findByDutyDate(mockToday))
                .thenReturn(List.of(createAssignment("10:00 AM", "10:00 AM", mockToday, "Nurses", "", "")));
        when(dutyShiftAssignmentRepository.findByDutyDate(mockYesterday)).thenReturn(Collections.emptyList());

        NurseContextDto dto = nurseContextService.getContextForNurse("N101");
        assertEquals("INVALID_DUTY_SCHEDULE", dto.getDutyContextStatus());
    }

    @Test
    void testConflictShift() {
        setMockTime("12:30");
        when(dutyShiftAssignmentRepository.findByDutyDate(mockToday))
                .thenReturn(List.of(
                        createAssignment("08:00 AM", "04:00 PM", mockToday, "Nurses", "", ""),
                        createAssignment("12:00 PM", "06:00 PM", mockToday, "Nurses", "", "")
                ));
        when(dutyShiftAssignmentRepository.findByDutyDate(mockYesterday)).thenReturn(Collections.emptyList());

        NurseContextDto dto = nurseContextService.getContextForNurse("N101");
        assertEquals("CONFLICT", dto.getDutyContextStatus());
    }

    @Test
    void testConsultationSubtypeBoundaries() {
        nurse.setNurseCategory("OUTPATIENT_NURSE");
        when(dutyShiftAssignmentRepository.findByDutyDate(mockYesterday)).thenReturn(Collections.emptyList());
        when(dutyShiftAssignmentRepository.findByDutyDate(mockToday))
                .thenReturn(List.of(createAssignment("10:00 AM", "03:00 PM", mockToday, "Nurses", "Outpatient (OPD)", "Doctor Consultation")));

        // 09:59 inactive
        setMockTime("09:59");
        assertEquals("NO_ACTIVE_DUTY", nurseContextService.getContextForNurse("N101").getDutyContextStatus());

        // 10:00 active
        setMockTime("10:00");
        NurseContextDto dto = nurseContextService.getContextForNurse("N101");
        assertEquals("ACTIVE", dto.getDutyContextStatus());
        assertEquals("DOCTOR_CONSULTATION", dto.getClinicalAreaType());

        // 14:59 active
        setMockTime("14:59");
        assertEquals("ACTIVE", nurseContextService.getContextForNurse("N101").getDutyContextStatus());

        // 15:00 inactive (end exclusive)
        setMockTime("15:00");
        assertEquals("NO_ACTIVE_DUTY", nurseContextService.getContextForNurse("N101").getDutyContextStatus());

        // 15:01 inactive
        setMockTime("15:01");
        assertEquals("NO_ACTIVE_DUTY", nurseContextService.getContextForNurse("N101").getDutyContextStatus());
    }

    @Test
    void testConsultationGap() {
        nurse.setNurseCategory("OUTPATIENT_NURSE");
        when(dutyShiftAssignmentRepository.findByDutyDate(mockYesterday)).thenReturn(Collections.emptyList());
        when(dutyShiftAssignmentRepository.findByDutyDate(mockToday))
                .thenReturn(List.of(
                        createAssignment("09:00 AM", "11:00 AM", mockToday, "Nurses", "Outpatient (OPD)", "Doctor Consultation"),
                        createAssignment("02:00 PM", "04:00 PM", mockToday, "Nurses", "Outpatient (OPD)", "Doctor Consultation")
                ));
        
        setMockTime("12:00");
        assertEquals("NO_ACTIVE_DUTY", nurseContextService.getContextForNurse("N101").getDutyContextStatus());
    }

    @Test
    void testAllSixRoles() {
        String[] roles = {"STAFF_NURSE", "ICU_NURSE", "OT_NURSE", "DRESSING_NURSE", "OUTPATIENT_NURSE", "HEAD_NURSE"};
        for (String role : roles) {
            nurse.setNurseCategory(role);
            if ("HEAD_NURSE".equals(role)) {
                when(dutyShiftAssignmentRepository.findByDutyDate(LocalDate.of(2026, 8, 2)))
                        .thenReturn(List.of(createAssignment("08:00 AM", "04:00 PM", LocalDate.of(2026, 8, 2), "Nurses", "", "")));
                when(dutyShiftAssignmentRepository.findByDutyDate(LocalDate.of(2026, 8, 1)))
                        .thenReturn(Collections.emptyList());
            } else {
                when(dutyShiftAssignmentRepository.findByDutyDate(mockToday))
                        .thenReturn(List.of(createAssignment("08:00 AM", "04:00 PM", mockToday, "Nurses", "", "")));
                when(dutyShiftAssignmentRepository.findByDutyDate(mockYesterday))
                        .thenReturn(Collections.emptyList());
            }
            setMockTime("12:00");
            assertEquals("ACTIVE", nurseContextService.getContextForNurse("N101").getDutyContextStatus());
            
            // Expected assignment types (except Consultation which requires subtype logic)
            String expectedAssignmentType = role;
            if (role.equals("OUTPATIENT_NURSE")) {
                // Should stay OUTPATIENT_NURSE for normal outpatient
                assertEquals("OUTPATIENT_NURSE", nurseContextService.getContextForNurse("N101").getAssignmentType());
            } else {
                assertEquals(expectedAssignmentType, nurseContextService.getContextForNurse("N101").getAssignmentType());
            }
        }
    }
}
