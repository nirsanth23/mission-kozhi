package com.hms.Backend.nurse.service;

import com.hms.Backend.admin.model.NurseRoomAssignment;
import com.hms.Backend.admin.model.Surgery;
import com.hms.Backend.admin.repository.SurgeryRepository;
import com.hms.Backend.login.model.User;
import com.hms.Backend.login.repository.UserRepository;
import com.hms.Backend.nurse.model.SurgeryNursingEvent;
import com.hms.Backend.nurse.model.SurgeryNursingRecord;
import com.hms.Backend.nurse.repository.SurgeryNursingEventRepository;
import com.hms.Backend.nurse.repository.SurgeryNursingRecordRepository;
import com.hms.Backend.receptionist.model.Inpatient;
import com.hms.Backend.receptionist.repository.InpatientRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;

@Service
public class NurseSurgeryService {

    @Autowired
    private SurgeryRepository surgeryRepository;

    @Autowired
    private NurseScheduleService nurseScheduleService;

    @Autowired
    private SurgeryNursingRecordRepository nursingRecordRepository;

    @Autowired
    private SurgeryNursingEventRepository nursingEventRepository;

    @Autowired
    private InpatientRepository inpatientRepository;

    @Autowired
    private UserRepository userRepository;
    
    @Autowired
    private com.hms.Backend.nurse.util.HospitalClockProvider clockProvider;

    private List<String> getAssignedOTRooms(String nurseId) {
        Map<String, Object> schedule = nurseScheduleService.getTodaySchedule(nurseId);
        List<NurseRoomAssignment> inpatientAssignments = (List<NurseRoomAssignment>) schedule.get("inpatient");
        List<String> assignedRooms = new ArrayList<>();
        
        if (inpatientAssignments != null) {
            for (NurseRoomAssignment assignment : inpatientAssignments) {
                String room = assignment.getRoomNumber();
                String ward = assignment.getWardUnit();
                
                if (room != null) {
                    assignedRooms.add(room);
                    if (!room.toUpperCase().contains("OT")) {
                        assignedRooms.add("OT " + room);
                        assignedRooms.add("OT Room " + room.replace("Room ", "").trim());
                    }
                }
                if (ward != null) {
                    assignedRooms.add(ward);
                    if (!ward.toUpperCase().contains("OT")) {
                        assignedRooms.add("OT " + ward);
                        assignedRooms.add("OT Room " + ward.replace("Room ", "").trim());
                    }
                }
            }
        }
        return assignedRooms;
    }

    public List<Map<String, Object>> getTodaySurgeries(String nurseId) {
        List<String> assignedRooms = getAssignedOTRooms(nurseId);
        if (assignedRooms.isEmpty()) {
            return Collections.emptyList();
        }

        LocalDate today = LocalDate.now(clockProvider.getClock());
        List<Map<String, Object>> result = new ArrayList<>();
        Set<Long> processedIds = new HashSet<>();

        for (String room : assignedRooms) {
            List<Surgery> surgeries = surgeryRepository.findByOtRoom(room);
            for (Surgery s : surgeries) {
                if (!processedIds.contains(s.getId()) && ("In Progress".equalsIgnoreCase(s.getStatus()) || (s.getSurgeryDate() != null && s.getSurgeryDate().equals(today)))) {
                    Map<String, Object> map = new HashMap<>();
                    map.put("surgery", s);
                    map.put("ward", getPatientWard(s.getPatientId()));
                    result.add(map);
                    processedIds.add(s.getId());
                }
            }
        }
        return result;
    }

    public Map<String, Object> getCurrentSurgery(String nurseId) {
        List<String> assignedRooms = getAssignedOTRooms(nurseId);
        if (assignedRooms.isEmpty()) {
            return null;
        }

        for (String room : assignedRooms) {
            List<Surgery> surgeries = surgeryRepository.findByOtRoom(room);
            for (Surgery s : surgeries) {
                if ("In Progress".equalsIgnoreCase(s.getStatus())) {
                    Map<String, Object> map = new HashMap<>();
                    map.put("surgery", s);
                    map.put("ward", getPatientWard(s.getPatientId()));
                    return map;
                }
            }
        }
        return null;
    }

    private String getPatientWard(String patientId) {
        List<Inpatient> admissions = inpatientRepository.findByStatusNot("DISCHARGED");
        for (Inpatient ip : admissions) {
            if (patientId.equals(ip.getPatientId())) {
                return ip.getWard() + " - " + ip.getRoom();
            }
        }
        return "Not Admitted";
    }

    public Map<String, Object> getSurgeryRecord(Long surgeryId, String nurseId) {
        verifyAccess(surgeryId, nurseId);

        Map<String, Object> result = new HashMap<>();
        Surgery surgery = surgeryRepository.findById(surgeryId).orElseThrow(() -> new RuntimeException("Surgery not found"));
        
        Optional<SurgeryNursingRecord> recordOpt = nursingRecordRepository.findBySurgeryId(surgeryId);
        List<SurgeryNursingEvent> events = nursingEventRepository.findBySurgeryIdOrderByEventTimeAsc(surgeryId);

        result.put("status", surgery.getStatus());
        result.put("actualStartTime", surgery.getActualStartTime());
        result.put("actualEndTime", surgery.getActualEndTime());
        result.put("totalDuration", surgery.getTotalDuration());
        result.put("scheduledStartTime", surgery.getStartTime());
        result.put("patientName", surgery.getPatientName());
        result.put("patientId", surgery.getPatientId());
        result.put("procedureName", surgery.getProcedureName());
        result.put("doctorName", surgery.getDoctorName());
        result.put("otRoom", surgery.getOtRoom());
        
        result.put("record", recordOpt.orElse(null));
        result.put("events", events);

        return result;
    }

    public SurgeryNursingRecord saveRecord(Long surgeryId, String nurseId, SurgeryNursingRecord newRecord) {
        verifyAccess(surgeryId, nurseId);
        
        Surgery surgery = surgeryRepository.findByIdWithPessimisticWrite(surgeryId)
            .orElseThrow(() -> new RuntimeException("Surgery not found"));
        if (!"In Progress".equalsIgnoreCase(surgery.getStatus())) {
            throw new RuntimeException("Surgery is not In Progress. Record is read-only.");
        }

        Optional<SurgeryNursingRecord> existingOpt = nursingRecordRepository.findBySurgeryId(surgeryId);
        SurgeryNursingRecord recordToSave = existingOpt.orElse(new SurgeryNursingRecord());
        
        recordToSave.setSurgeryId(surgeryId);
        recordToSave.setSafetyCheckConfirmed(newRecord.getSafetyCheckConfirmed());
        recordToSave.setPositioning(newRecord.getPositioning());
        recordToSave.setSkinPrepCompleted(newRecord.getSkinPrepCompleted());
        
        recordToSave.setInitialInstrumentsStatus(newRecord.getInitialInstrumentsStatus());
        recordToSave.setInitialSpongesStatus(newRecord.getInitialSpongesStatus());
        recordToSave.setInitialNeedlesStatus(newRecord.getInitialNeedlesStatus());
        
        recordToSave.setFinalInstrumentsStatus(newRecord.getFinalInstrumentsStatus());
        recordToSave.setFinalSpongesStatus(newRecord.getFinalSpongesStatus());
        recordToSave.setFinalNeedlesStatus(newRecord.getFinalNeedlesStatus());
        
        if (("Discrepancy".equalsIgnoreCase(recordToSave.getInitialInstrumentsStatus()) ||
             "Discrepancy".equalsIgnoreCase(recordToSave.getInitialSpongesStatus()) ||
             "Discrepancy".equalsIgnoreCase(recordToSave.getInitialNeedlesStatus()) ||
             "Discrepancy".equalsIgnoreCase(recordToSave.getFinalInstrumentsStatus()) ||
             "Discrepancy".equalsIgnoreCase(recordToSave.getFinalSpongesStatus()) ||
             "Discrepancy".equalsIgnoreCase(recordToSave.getFinalNeedlesStatus())) && 
             (recordToSave.getCountDiscrepancyNote() == null || recordToSave.getCountDiscrepancyNote().trim().isEmpty())) {
             throw new com.hms.Backend.nurse.exception.NurseValidationException("COUNT_DISCREPANCY_NOTE_REQUIRED", "A discrepancy note is required when any surgical count has a discrepancy.");
        }
        
        recordToSave.setCountDiscrepancyNote(newRecord.getCountDiscrepancyNote());
        
        recordToSave.setSpecimenCollected(newRecord.getSpecimenCollected());
        recordToSave.setSpecimenDescription(newRecord.getSpecimenDescription());
        recordToSave.setSpecimenLabelConfirmed(newRecord.getSpecimenLabelConfirmed());
        if (newRecord.getSpecimenCollected() != null && newRecord.getSpecimenCollected() && recordToSave.getSpecimenCollectedTime() == null) {
             recordToSave.setSpecimenCollectedTime(LocalDateTime.now());
        }
        recordToSave.setSpecimenDestination(newRecord.getSpecimenDestination());
        recordToSave.setSpecimenNote(newRecord.getSpecimenNote());

        if (Boolean.FALSE.equals(recordToSave.getSpecimenCollected())) {
            recordToSave.setSpecimenDescription(null);
            recordToSave.setSpecimenLabelConfirmed(false);
            recordToSave.setSpecimenDestination(null);
            recordToSave.setSpecimenNote(null);
        }

        recordToSave.setEquipmentDeviceName(newRecord.getEquipmentDeviceName());
        recordToSave.setEquipmentIdentifier(newRecord.getEquipmentIdentifier());
        recordToSave.setEquipmentNote(newRecord.getEquipmentNote());

        recordToSave.setSignOutCompleted(newRecord.getSignOutCompleted());
        if (newRecord.getSignOutCompleted() != null && newRecord.getSignOutCompleted() && recordToSave.getSignOutTime() == null) {
            recordToSave.setSignOutTime(LocalDateTime.now());
        }

        recordToSave.setUpdatedBy(nurseId);
        
        // Compute diff
        List<Map<String, Object>> changes = new ArrayList<>();
        addDiff(changes, "Safety Check Confirmed", existingOpt.map(SurgeryNursingRecord::getSafetyCheckConfirmed).orElse(null), newRecord.getSafetyCheckConfirmed());
        addDiff(changes, "Positioning", existingOpt.map(SurgeryNursingRecord::getPositioning).orElse(null), newRecord.getPositioning());
        addDiff(changes, "Skin Prep", existingOpt.map(SurgeryNursingRecord::getSkinPrepCompleted).orElse(null), newRecord.getSkinPrepCompleted());
        addDiff(changes, "Initial Instruments", existingOpt.map(SurgeryNursingRecord::getInitialInstrumentsStatus).orElse(null), newRecord.getInitialInstrumentsStatus());
        addDiff(changes, "Initial Sponges", existingOpt.map(SurgeryNursingRecord::getInitialSpongesStatus).orElse(null), newRecord.getInitialSpongesStatus());
        addDiff(changes, "Initial Needles", existingOpt.map(SurgeryNursingRecord::getInitialNeedlesStatus).orElse(null), newRecord.getInitialNeedlesStatus());
        addDiff(changes, "Final Instruments", existingOpt.map(SurgeryNursingRecord::getFinalInstrumentsStatus).orElse(null), newRecord.getFinalInstrumentsStatus());
        addDiff(changes, "Final Sponges", existingOpt.map(SurgeryNursingRecord::getFinalSpongesStatus).orElse(null), newRecord.getFinalSpongesStatus());
        addDiff(changes, "Final Needles", existingOpt.map(SurgeryNursingRecord::getFinalNeedlesStatus).orElse(null), newRecord.getFinalNeedlesStatus());
        addDiff(changes, "Discrepancy Note", existingOpt.map(SurgeryNursingRecord::getCountDiscrepancyNote).orElse(null), newRecord.getCountDiscrepancyNote());
        addDiff(changes, "Specimen Collected", existingOpt.map(SurgeryNursingRecord::getSpecimenCollected).orElse(null), newRecord.getSpecimenCollected());
        addDiff(changes, "Specimen Description", existingOpt.map(SurgeryNursingRecord::getSpecimenDescription).orElse(null), newRecord.getSpecimenDescription());
        addDiff(changes, "Equipment Details", existingOpt.map(SurgeryNursingRecord::getEquipmentDeviceName).orElse(null), newRecord.getEquipmentDeviceName());
        addDiff(changes, "Sign-Out Completed", existingOpt.map(SurgeryNursingRecord::getSignOutCompleted).orElse(null), newRecord.getSignOutCompleted());

        SurgeryNursingRecord saved = nursingRecordRepository.save(recordToSave);

        if (!changes.isEmpty()) {
            SurgeryNursingEvent auditEvent = new SurgeryNursingEvent();
            auditEvent.setSurgeryId(surgeryId);
            auditEvent.setNurseId(nurseId);
            auditEvent.setEventType("Record Update");
            auditEvent.setNote("Intraoperative record was updated");
            
            try {
                com.fasterxml.jackson.databind.ObjectMapper mapper = new com.fasterxml.jackson.databind.ObjectMapper();
                String detailsJson = mapper.writeValueAsString(Collections.singletonMap("changes", changes));
                auditEvent.setDetails(detailsJson);
            } catch (Exception e) {
                // Fallback
                auditEvent.setDetails("{\"updatedFields\": [\"Multiple fields updated\"]}");
            }
            
            auditEvent.setEventTime(LocalDateTime.now());
            nursingEventRepository.save(auditEvent);
        }

        return saved;
    }

    private void addDiff(List<Map<String, Object>> changes, String fieldName, Object oldVal, Object newVal) {
        if (!Objects.equals(oldVal, newVal)) {
            Map<String, Object> diff = new HashMap<>();
            diff.put("field", fieldName);
            diff.put("old", oldVal != null ? oldVal.toString() : "None");
            diff.put("new", newVal != null ? newVal.toString() : "None");
            changes.add(diff);
        }
    }

    public SurgeryNursingEvent addEvent(Long surgeryId, String nurseId, SurgeryNursingEvent event) {
        verifyAccess(surgeryId, nurseId);
        
        Surgery surgery = surgeryRepository.findByIdWithPessimisticWrite(surgeryId)
            .orElseThrow(() -> new RuntimeException("Surgery not found"));
        if (!"In Progress".equalsIgnoreCase(surgery.getStatus())) {
            throw new RuntimeException("Surgery is not In Progress. Cannot add events.");
        }

        event.setSurgeryId(surgeryId);
        event.setNurseId(nurseId);
        event.setEventTime(LocalDateTime.now());
        return nursingEventRepository.save(event);
    }

    @Autowired
    private NurseContextService nurseContextService;

    public List<Map<String, Object>> getCompletedSurgeries(String nurseId) {
        com.hms.Backend.nurse.dto.NurseContextDto context = nurseContextService.getContextForNurse(nurseId);
        List<Map<String, Object>> result = new ArrayList<>();
        Set<Long> processedIds = new HashSet<>();
        
        if ("HEAD_NURSE".equalsIgnoreCase(context.getAssignmentType())) {
            List<Surgery> surgeries = surgeryRepository.findByStatusOrderBySurgeryDateDesc("Completed");
            for (Surgery s : surgeries) {
                if (!processedIds.contains(s.getId())) {
                    Map<String, Object> map = new HashMap<>();
                    map.put("surgery", s);
                    map.put("ward", getPatientWard(s.getPatientId()));
                    result.add(map);
                    processedIds.add(s.getId());
                }
            }
        } else {
            List<String> assignedRooms = getAssignedOTRooms(nurseId);
            if (assignedRooms.isEmpty()) return result;
            
            LocalDate today = LocalDate.now(clockProvider.getClock());
            for (String room : assignedRooms) {
                List<Surgery> surgeries = surgeryRepository.findByOtRoom(room);
                for (Surgery s : surgeries) {
                    if (!processedIds.contains(s.getId()) && "Completed".equalsIgnoreCase(s.getStatus())) {
                        LocalDate completedDate = null;
                        if (s.getActualEndTime() != null) {
                            completedDate = s.getActualEndTime().atZone(clockProvider.getClock().getZone()).toLocalDate();
                        } else if (s.getUpdatedAt() != null) {
                            completedDate = s.getUpdatedAt().atZone(clockProvider.getClock().getZone()).toLocalDate();
                        } else if (s.getSurgeryDate() != null) {
                            completedDate = s.getSurgeryDate();
                        }

                        if (completedDate != null && completedDate.equals(today)) {
                            Map<String, Object> map = new HashMap<>();
                            map.put("surgery", s);
                            map.put("ward", getPatientWard(s.getPatientId()));
                            result.add(map);
                            processedIds.add(s.getId());
                        }
                    }
                }
            }
        }
        return result;
    }

    private void verifyAccess(Long surgeryId, String nurseId) {
        com.hms.Backend.nurse.dto.NurseContextDto context = nurseContextService.getContextForNurse(nurseId);
        if ("HEAD_NURSE".equalsIgnoreCase(context.getAssignmentType())) {
            return;
        }
        
        Surgery surgery = surgeryRepository.findById(surgeryId).orElseThrow(() -> new RuntimeException("Surgery not found"));
        List<String> assignedRooms = getAssignedOTRooms(nurseId);
        if (!assignedRooms.contains(surgery.getOtRoom())) {
            throw new RuntimeException("Access Denied: You are not assigned to this Operation Theatre today.");
        }
    }

    public Map<String, Object> getOTDashboardStats(String nurseId) {
        // 1. Verify Role & Active Duty
        com.hms.Backend.nurse.dto.NurseContextDto context = nurseContextService.getContextForNurse(nurseId);
        if (!"OT_NURSE".equalsIgnoreCase(context.getNurseCategory())) {
            throw new RuntimeException("Access Denied: You do not have the required OT Nurse role.");
        }
        nurseContextService.requireActiveDuty(nurseId);

        // 2. Fetch assigned rooms securely
        List<String> assignedRooms = getAssignedOTRooms(nurseId);
        if (assignedRooms.isEmpty()) {
            throw new RuntimeException("No active OT room assigned for your current shift.");
        }

        LocalDate today = LocalDate.now(clockProvider.getClock());
        LocalDateTime now = LocalDateTime.now(clockProvider.getClock());

        List<Surgery> todaySurgeries = new ArrayList<>();
        Set<Long> processedIds = new HashSet<>();

        // Fetch all relevant surgeries for today in assigned rooms
        for (String room : assignedRooms) {
            List<Surgery> roomSurgeries = surgeryRepository.findByOtRoom(room);
            for (Surgery s : roomSurgeries) {
                if (!processedIds.contains(s.getId())) {
                    boolean isTodayScheduled = (s.getSurgeryDate() != null && s.getSurgeryDate().equals(today));
                    boolean isInProgress = "In Progress".equalsIgnoreCase(s.getStatus());
                    
                    LocalDate completedDate = null;
                    if ("Completed".equalsIgnoreCase(s.getStatus())) {
                        if (s.getActualEndTime() != null) {
                            completedDate = s.getActualEndTime().atZone(clockProvider.getClock().getZone()).toLocalDate();
                        }
                    }
                    boolean isCompletedToday = (completedDate != null && completedDate.equals(today));

                    if (isTodayScheduled || isInProgress || isCompletedToday) {
                        todaySurgeries.add(s);
                        processedIds.add(s.getId());
                    }
                }
            }
        }

        // 3. Compute KPIs
        int todayCasesCount = 0;
        int inProgressCount = 0;
        int completedTodayCount = 0;

        List<Surgery> currentOperations = new ArrayList<>();
        Surgery nextCase = null;

        for (Surgery s : todaySurgeries) {
            // KPI: Today's Cases
            if (s.getSurgeryDate() != null && s.getSurgeryDate().equals(today)) {
                todayCasesCount++;
            }

            // KPI: Completed Today
            if ("Completed".equalsIgnoreCase(s.getStatus()) && s.getActualEndTime() != null) {
                if (s.getActualEndTime().atZone(clockProvider.getClock().getZone()).toLocalDate().equals(today)) {
                    completedTodayCount++;
                }
            }

            // KPI: In Progress
            if ("In Progress".equalsIgnoreCase(s.getStatus())) {
                inProgressCount++;
                currentOperations.add(s);
            }

            // KPI: Next Case logic (Scheduled and not started)
            if ("Scheduled".equalsIgnoreCase(s.getStatus()) && s.getSurgeryDate() != null && s.getStartTime() != null) {
                if (nextCase == null) {
                    nextCase = s;
                } else {
                    // Compare datetimes
                    try {
                        java.time.LocalTime t1 = s.getStartTime();
                        java.time.LocalTime t2 = nextCase.getStartTime();
                        LocalDateTime dt1 = LocalDateTime.of(s.getSurgeryDate(), t1);
                        LocalDateTime dt2 = LocalDateTime.of(nextCase.getSurgeryDate(), t2);
                        if (dt1.isBefore(dt2)) {
                            nextCase = s;
                        }
                    } catch (Exception ignored) {}
                }
            }
        }

        // Sort schedule preview
        List<Map<String, Object>> schedulePreview = new ArrayList<>();
        todaySurgeries.sort((a, b) -> {
            if (a.getStartTime() == null) return 1;
            if (b.getStartTime() == null) return -1;
            return a.getStartTime().compareTo(b.getStartTime());
        });

        for (int i = 0; i < Math.min(4, todaySurgeries.size()); i++) {
            Surgery s = todaySurgeries.get(i);
            Map<String, Object> map = new HashMap<>();
            map.put("surgery", s);
            map.put("ward", getPatientWard(s.getPatientId()));
            schedulePreview.add(map);
        }

        // Resolve current operation securely (fail safe on conflict)
        Map<String, Object> currentOperationMap = null;
        if (inProgressCount > 1) {
            // Data conflict state
            Map<String, Object> conflictMap = new HashMap<>();
            conflictMap.put("error", "CONFLICT");
            conflictMap.put("message", "Multiple surgeries marked as In Progress. Please resolve schedule conflicts.");
            currentOperationMap = conflictMap;
        } else if (inProgressCount == 1) {
            Surgery currentSurg = currentOperations.get(0);
            Map<String, Object> map = new HashMap<>();
            map.put("surgery", currentSurg);
            map.put("ward", getPatientWard(currentSurg.getPatientId()));
            currentOperationMap = map;
        }

        Map<String, Object> nextCaseMap = null;
        if (nextCase != null) {
            nextCaseMap = new HashMap<>();
            nextCaseMap.put("surgery", nextCase);
            nextCaseMap.put("ward", getPatientWard(nextCase.getPatientId()));
        }

        // Build Response
        Map<String, Object> response = new HashMap<>();
        response.put("todayCasesCount", todayCasesCount);
        response.put("inProgressCount", inProgressCount);
        response.put("completedTodayCount", completedTodayCount);
        
        response.put("currentOperation", currentOperationMap);
        response.put("nextCase", nextCaseMap);
        response.put("schedulePreview", schedulePreview);
        
        // Assigned Context Info for Header
        response.put("nurseName", context.getNurseName());
        response.put("assignedOtRoom", assignedRooms.get(0)); // taking the first primary matched room
        response.put("shiftLabel", context.getShiftLabel());

        return response;
    }
}
