package com.hms.Backend.nurse.service;

import com.hms.Backend.admin.model.AdminDutyScheduleShift;
import com.hms.Backend.admin.model.AdminDutyShiftAssignment;
import com.hms.Backend.admin.model.NurseRoomAssignment;
import com.hms.Backend.admin.repository.AdminDutyScheduleShiftRepository;
import com.hms.Backend.admin.repository.AdminDutyShiftAssignmentRepository;
import com.hms.Backend.admin.repository.NurseRoomAssignmentRepository;
import com.hms.Backend.admin.repository.NurseRepository;
import com.hms.Backend.admin.repository.WardRepository;
import com.hms.Backend.nurse.dto.WardInchargeUpdateRequest;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Spy;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.Collections;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class HeadNurseServiceTest {

    @InjectMocks
    @Spy
    private HeadNurseService headNurseService;

    @Mock private NurseRepository nurseRepository;
    @Mock private NurseRoomAssignmentRepository nurseRoomAssignmentRepository;
    @Mock private WardRepository wardRepository;
    @Mock private AdminDutyShiftAssignmentRepository dutyShiftAssignmentRepository;
    @Mock private AdminDutyScheduleShiftRepository shiftRepository;

    @Test
    void testUpdateWardIncharge_PastDate_ThrowsException() {
        // Stub hospitalToday to return a fixed date
        doReturn(LocalDate.of(2026, 8, 14)).when(headNurseService).hospitalToday();

        WardInchargeUpdateRequest request = new WardInchargeUpdateRequest();
        request.setDate("2026-08-13"); // Yesterday
        request.setWardCode("WARD_A");
        request.setShiftId(1L);
        request.setNurseId("nurse1");

        RuntimeException ex = assertThrows(RuntimeException.class, () -> {
            headNurseService.updateWardIncharge(request);
        });

        assertEquals("Cannot modify past shift assignments.", ex.getMessage());
        verify(dutyShiftAssignmentRepository, never()).findCandidatesForWardAndShift(any(), any(), any());
    }

    @Test
    void testUpdateWardIncharge_PastShiftToday_ThrowsException() {
        // Stub hospitalToday and hospitalNowTime
        doReturn(LocalDate.of(2026, 8, 14)).when(headNurseService).hospitalToday();
        doReturn(LocalTime.of(15, 0)).when(headNurseService).hospitalNowTime(); // 3:00 PM

        WardInchargeUpdateRequest request = new WardInchargeUpdateRequest();
        request.setDate("2026-08-14"); // Today
        request.setWardCode("WARD_A");
        request.setShiftId(1L);
        request.setNurseId("nurse1");

        AdminDutyScheduleShift shift = new AdminDutyScheduleShift();
        shift.setId(1L);
        shift.setStartTime("09:00 AM");
        shift.setEndTime("01:00 PM"); // Ended in the past relative to 3:00 PM

        when(dutyShiftAssignmentRepository.findShiftsByWardAndDate(eq("WARD_A"), any(LocalDate.class)))
                .thenReturn(Collections.singletonList(shift));

        RuntimeException ex = assertThrows(RuntimeException.class, () -> {
            headNurseService.updateWardIncharge(request);
        });

        assertEquals("Cannot modify past shift assignments.", ex.getMessage());
    }

    @Test
    void testUpdateWardIncharge_Success() {
        // Stub hospitalToday
        doReturn(LocalDate.of(2026, 8, 14)).when(headNurseService).hospitalToday();

        WardInchargeUpdateRequest request = new WardInchargeUpdateRequest();
        request.setDate("2026-08-15"); // Tomorrow (always valid)
        request.setWardCode("WARD_B");
        request.setShiftId(2L);
        request.setNurseId("nurse1");

        AdminDutyShiftAssignment otherAssignment = new AdminDutyShiftAssignment();
        otherAssignment.setStaffId("nurse2");

        NurseRoomAssignment otherNra = new NurseRoomAssignment();
        otherNra.setWardUnit("WARD_B");
        otherNra.setShiftId(2L);
        otherNra.setWorkType("Ward In-charge");

        NurseRoomAssignment targetNra = new NurseRoomAssignment();
        targetNra.setNurseId("nurse1");
        targetNra.setWardUnit("WARD_B");
        targetNra.setShiftId(2L);
        targetNra.setWorkType("General Care");

        when(dutyShiftAssignmentRepository.findCandidatesForWardAndShift(any(LocalDate.class), eq(2L), eq("WARD_B")))
                .thenReturn(Collections.singletonList(otherAssignment));
        when(nurseRoomAssignmentRepository.findByNurseIdOnDate(eq("nurse2"), any(LocalDate.class)))
                .thenReturn(Collections.singletonList(otherNra));
        when(nurseRoomAssignmentRepository.findByNurseIdOnDate(eq("nurse1"), any(LocalDate.class)))
                .thenReturn(Collections.singletonList(targetNra));

        headNurseService.updateWardIncharge(request);

        // Verify other nurse was demoted
        assertEquals("General Care", otherNra.getWorkType());
        // Verify selected nurse was promoted
        assertEquals("In-charge", targetNra.getWorkType());

        verify(nurseRoomAssignmentRepository, times(1)).save(otherNra);
        verify(nurseRoomAssignmentRepository, times(1)).save(targetNra);
    }
}
