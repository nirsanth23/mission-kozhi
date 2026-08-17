package com.hms.Backend.nurse.service;

import com.hms.Backend.admin.model.NurseRoomAssignment;
import com.hms.Backend.admin.model.Surgery;
import com.hms.Backend.admin.repository.SurgeryRepository;
import com.hms.Backend.nurse.dto.NurseContextDto;
import com.hms.Backend.nurse.util.HospitalClockProvider;
import com.hms.Backend.receptionist.repository.InpatientRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.MockitoAnnotations;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.*;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

public class NurseSurgeryServiceTest {

    @Mock
    private SurgeryRepository surgeryRepository;

    @Mock
    private NurseScheduleService nurseScheduleService;

    @Mock
    private NurseContextService nurseContextService;

    @Mock
    private HospitalClockProvider clockProvider;

    @Mock
    private InpatientRepository inpatientRepository;

    @InjectMocks
    private NurseSurgeryService nurseSurgeryService;

    private Clock fixedClock;
    private final String NURSE_ID = "N-123";
    private final String OT_ROOM = "OT Room 112";

    @BeforeEach
    public void setup() {
        MockitoAnnotations.openMocks(this);
        // Fixed date: 2026-08-18T10:00:00Z
        fixedClock = Clock.fixed(Instant.parse("2026-08-18T10:00:00Z"), ZoneId.of("UTC"));
        when(clockProvider.getClock()).thenReturn(fixedClock);
        when(inpatientRepository.findByStatusNot(anyString())).thenReturn(Collections.emptyList());
    }

    private void mockNurseContext(String role, String dutyStatus) {
        NurseContextDto context = new NurseContextDto();
        context.setNurseCategory(role);
        context.setDutyContextStatus(dutyStatus);
        when(nurseContextService.getContextForNurse(NURSE_ID)).thenReturn(context);
        if (!"ACTIVE".equals(dutyStatus)) {
            doThrow(new RuntimeException("NO_ACTIVE_DUTY")).when(nurseContextService).requireActiveDuty(NURSE_ID);
        }
    }

    private void mockAssignedRooms(String... rooms) {
        Map<String, Object> schedule = new HashMap<>();
        List<NurseRoomAssignment> assignments = new ArrayList<>();
        for (String room : rooms) {
            NurseRoomAssignment assignment = new NurseRoomAssignment();
            assignment.setRoomNumber(room);
            assignments.add(assignment);
        }
        schedule.put("inpatient", assignments);
        when(nurseScheduleService.getTodaySchedule(NURSE_ID)).thenReturn(schedule);
    }

    @Test
    public void testGetOTDashboardStats_NotOTNurse_ThrowsException() {
        mockNurseContext("STAFF_NURSE", "ACTIVE");
        assertThrows(RuntimeException.class, () -> nurseSurgeryService.getOTDashboardStats(NURSE_ID));
    }

    @Test
    public void testGetOTDashboardStats_OffDuty_ThrowsException() {
        mockNurseContext("OT_NURSE", "NO_ACTIVE_DUTY");
        assertThrows(RuntimeException.class, () -> nurseSurgeryService.getOTDashboardStats(NURSE_ID));
    }

    @Test
    public void testGetOTDashboardStats_NoAssignedOTRoom_ThrowsException() {
        mockNurseContext("OT_NURSE", "ACTIVE");
        when(nurseScheduleService.getTodaySchedule(NURSE_ID)).thenReturn(new HashMap<>());
        
        Exception ex = assertThrows(RuntimeException.class, () -> nurseSurgeryService.getOTDashboardStats(NURSE_ID));
        assertTrue(ex.getMessage().contains("No active OT room assigned"));
    }

    @Test
    public void testGetOTDashboardStats_Success_CountsAndLogic() {
        mockNurseContext("OT_NURSE", "ACTIVE");
        mockAssignedRooms("112"); // Automatically expanded to OT Room 112

        LocalDate today = LocalDate.now(fixedClock);
        LocalDateTime now = LocalDateTime.now(fixedClock);

        // Surgery 1: Scheduled earlier today (Completed)
        Surgery s1 = new Surgery();
        s1.setId(1L);
        s1.setSurgeryDate(today);
        s1.setStartTime(java.time.LocalTime.of(8, 0));
        s1.setStatus("Completed");
        s1.setActualEndTime(now.minusHours(1));
        s1.setOtRoom("OT Room 112");

        // Surgery 2: In Progress
        Surgery s2 = new Surgery();
        s2.setId(2L);
        s2.setSurgeryDate(today);
        s2.setStartTime(java.time.LocalTime.of(9, 30));
        s2.setStatus("In Progress");
        s2.setActualStartTime(now.minusMinutes(30));
        s2.setOtRoom("OT Room 112");

        // Surgery 3: Scheduled (Next case, delayed)
        Surgery s3 = new Surgery();
        s3.setId(3L);
        s3.setSurgeryDate(today);
        s3.setStartTime(java.time.LocalTime.of(9, 45));
        s3.setStatus("Scheduled");
        s3.setOtRoom("OT Room 112");

        // Surgery 4: Scheduled (Future case)
        Surgery s4 = new Surgery();
        s4.setId(4L);
        s4.setSurgeryDate(today);
        s4.setStartTime(java.time.LocalTime.of(11, 0));
        s4.setStatus("Scheduled");
        s4.setOtRoom("OT Room 112");

        when(surgeryRepository.findByOtRoom("OT Room 112")).thenReturn(Arrays.asList(s1, s2, s3, s4));

        Map<String, Object> stats = nurseSurgeryService.getOTDashboardStats(NURSE_ID);

        assertEquals(4, stats.get("todayCasesCount"));
        assertEquals(1, stats.get("inProgressCount"));
        assertEquals(1, stats.get("completedTodayCount"));
        
        Map<String, Object> currentOp = (Map<String, Object>) stats.get("currentOperation");
        assertNotNull(currentOp);
        assertEquals(s2, currentOp.get("surgery"));

        Map<String, Object> nextCase = (Map<String, Object>) stats.get("nextCase");
        assertNotNull(nextCase);
        // Next case should be the earliest unstarted scheduled case, which is s3 (09:45 AM)
        assertEquals(s3, nextCase.get("surgery"));

        List<Map<String, Object>> preview = (List<Map<String, Object>>) stats.get("schedulePreview");
        assertEquals(4, preview.size());
        // Preview should be ordered deterministically by start time
        assertEquals(s1, preview.get(0).get("surgery"));
        assertEquals(s2, preview.get(1).get("surgery"));
        assertEquals(s3, preview.get(2).get("surgery"));
        assertEquals(s4, preview.get(3).get("surgery"));
    }

    @Test
    public void testGetOTDashboardStats_ConflictState_MultipleInProgress() {
        mockNurseContext("OT_NURSE", "ACTIVE");
        mockAssignedRooms("112"); 

        LocalDate today = LocalDate.now(fixedClock);

        Surgery s1 = new Surgery();
        s1.setId(1L);
        s1.setSurgeryDate(today);
        s1.setStatus("In Progress");

        Surgery s2 = new Surgery();
        s2.setId(2L);
        s2.setSurgeryDate(today);
        s2.setStatus("In Progress");

        when(surgeryRepository.findByOtRoom(anyString())).thenReturn(Arrays.asList(s1, s2));

        Map<String, Object> stats = nurseSurgeryService.getOTDashboardStats(NURSE_ID);

        assertEquals(2, stats.get("inProgressCount"));
        
        Map<String, Object> currentOp = (Map<String, Object>) stats.get("currentOperation");
        assertNotNull(currentOp);
        assertEquals("CONFLICT", currentOp.get("error"));
        assertTrue(((String)currentOp.get("message")).contains("Multiple surgeries"));
    }

    @Mock
    private com.hms.Backend.nurse.repository.SurgeryNursingRecordRepository nursingRecordRepository;
    
    @Mock
    private com.hms.Backend.nurse.repository.SurgeryNursingEventRepository nursingEventRepository;

    @Test
    public void testSaveRecord_DiscrepancyNoteRequired() {
        mockNurseContext("OT_NURSE", "ACTIVE");
        
        Surgery s = new Surgery();
        s.setId(10L);
        s.setStatus("In Progress");
        s.setOtRoom(OT_ROOM);
        when(surgeryRepository.findById(10L)).thenReturn(Optional.of(s));
        when(surgeryRepository.findByIdWithPessimisticWrite(10L)).thenReturn(Optional.of(s));
        when(nursingRecordRepository.findBySurgeryId(10L)).thenReturn(Optional.empty());
        mockAssignedRooms("112");

        com.hms.Backend.nurse.model.SurgeryNursingRecord record = new com.hms.Backend.nurse.model.SurgeryNursingRecord();
        record.setInitialInstrumentsStatus("Discrepancy");
        record.setCountDiscrepancyNote(""); // Blank note

        com.hms.Backend.nurse.exception.NurseValidationException ex = assertThrows(
            com.hms.Backend.nurse.exception.NurseValidationException.class, 
            () -> nurseSurgeryService.saveRecord(10L, NURSE_ID, record)
        );
        assertEquals("COUNT_DISCREPANCY_NOTE_REQUIRED", ex.getCode());
    }

    @Test
    public void testSaveRecord_SpecimenNormalization() {
        mockNurseContext("OT_NURSE", "ACTIVE");
        
        Surgery s = new Surgery();
        s.setId(10L);
        s.setStatus("In Progress");
        s.setOtRoom(OT_ROOM);
        when(surgeryRepository.findById(10L)).thenReturn(Optional.of(s));
        when(surgeryRepository.findByIdWithPessimisticWrite(10L)).thenReturn(Optional.of(s));
        mockAssignedRooms("112");
        
        com.hms.Backend.nurse.model.SurgeryNursingRecord existing = new com.hms.Backend.nurse.model.SurgeryNursingRecord();
        existing.setSpecimenCollected(true);
        existing.setSpecimenDescription("Tumor");
        existing.setSpecimenLabelConfirmed(true);
        when(nursingRecordRepository.findBySurgeryId(10L)).thenReturn(Optional.of(existing));

        com.hms.Backend.nurse.model.SurgeryNursingRecord update = new com.hms.Backend.nurse.model.SurgeryNursingRecord();
        update.setSpecimenCollected(false); // Nurse unchecks it

        when(nursingRecordRepository.save(any())).thenAnswer(i -> i.getArgument(0));

        com.hms.Backend.nurse.model.SurgeryNursingRecord saved = nurseSurgeryService.saveRecord(10L, NURSE_ID, update);
        
        assertFalse(saved.getSpecimenCollected());
        assertNull(saved.getSpecimenDescription());
        assertFalse(saved.getSpecimenLabelConfirmed());
        assertNull(saved.getSpecimenDestination());
        assertNull(saved.getSpecimenNote());
    }
}
