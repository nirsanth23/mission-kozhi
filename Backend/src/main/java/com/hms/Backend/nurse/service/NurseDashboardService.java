package com.hms.Backend.nurse.service;

import com.hms.Backend.admin.model.Bed;
import com.hms.Backend.admin.repository.BedRepository;
import com.hms.Backend.nurse.repository.NurseVitalsRepository;
import com.hms.Backend.receptionist.repository.InpatientRepository;
import com.hms.Backend.receptionist.model.PatientAppointment;
import com.hms.Backend.receptionist.repository.PatientAppointmentRepository;
import com.hms.Backend.nurse.repository.NurseTaskRepository;
import com.hms.Backend.nurse.model.NurseTask;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import com.hms.Backend.util.AppConstants;

@Service
public class NurseDashboardService {

    @Autowired
    private InpatientRepository inpatientRepository;

    @Autowired
    private BedRepository bedRepository;

    @Autowired
    private NurseVitalsRepository nurseVitalsRepository;

    @Autowired
    private com.hms.Backend.admin.repository.AdminDutyShiftAssignmentRepository dutyShiftAssignmentRepository;

    @Autowired
    private com.hms.Backend.admin.repository.NurseRepository nurseRepository;

    private static final java.time.ZoneId HOSPITAL_ZONE = java.time.ZoneId.of("Asia/Colombo");
    private static final java.time.format.DateTimeFormatter TIME_FORMATTER = new java.time.format.DateTimeFormatterBuilder()
            .parseCaseInsensitive()
            .appendPattern("[hh:mm a][h:mm a][HH:mm][H:mm]")
            .toFormatter(java.util.Locale.ENGLISH);

    @Autowired
    private com.hms.Backend.admin.repository.OutpatientRoomAssignmentRepository outpatientRoomAssignmentRepository;

    @Autowired
    private com.hms.Backend.nurse.repository.NurseNotificationRepository nurseNotificationRepository;

    @Autowired
    private com.hms.Backend.receptionist.repository.PatientAppointmentRepository patientAppointmentRepository;

    @Autowired
    private com.hms.Backend.nurse.repository.NurseTaskRepository nurseTaskRepository;

    @Autowired
    private com.hms.Backend.nurse.service.NursePatientService nursePatientService;

    public Map<String, Object> getDashboardStats(String nurseId) {
        if (nurseId == null || nurseId.isEmpty() || AppConstants.STAFF_TYPE_ADMIN.equalsIgnoreCase(nurseId)) {
            return getGlobalStats();
        }

        java.time.LocalDate today = java.time.LocalDate.now(HOSPITAL_ZONE);
        List<com.hms.Backend.admin.model.AdminDutyShiftAssignment> todayAssignments = 
                dutyShiftAssignmentRepository.findByStaffIdAndDutyDate(nurseId, today);

        com.hms.Backend.admin.model.AdminDutyShiftAssignment activeAssignment = null;
        java.time.LocalTime now = java.time.LocalTime.now(HOSPITAL_ZONE);

        for (com.hms.Backend.admin.model.AdminDutyShiftAssignment assignment : todayAssignments) {
            if (assignment.getShift() != null && assignment.getShift().getStartTime() != null && assignment.getShift().getEndTime() != null) {
                try {
                    java.time.LocalTime start = java.time.LocalTime.parse(assignment.getShift().getStartTime().trim(), TIME_FORMATTER);
                    java.time.LocalTime end = java.time.LocalTime.parse(assignment.getShift().getEndTime().trim(), TIME_FORMATTER);
                    
                    if (start.isAfter(end)) {
                        if (now.equals(start) || now.isAfter(start) || now.equals(end) || now.isBefore(end)) {
                            activeAssignment = assignment;
                            break;
                        }
                    } else {
                        if ((now.equals(start) || now.isAfter(start)) && (now.equals(end) || now.isBefore(end))) {
                            activeAssignment = assignment;
                            break;
                        }
                    }
                } catch (Exception e) {}
            }
        }

        if (activeAssignment == null && !todayAssignments.isEmpty()) {
            activeAssignment = todayAssignments.get(0);
        }

        com.hms.Backend.admin.model.Nurse nurseObj = nurseRepository.findByNurseId(nurseId).orElse(null);
        String realTimeRole = "Nurse";
        if (nurseObj != null) {
            if (nurseObj.getNurseCategory() != null && !nurseObj.getNurseCategory().isEmpty()) {
                realTimeRole = nurseObj.getNurseCategory();
            } else if (nurseObj.getNurseType() != null && !nurseObj.getNurseType().isEmpty()) {
                realTimeRole = nurseObj.getNurseType();
            }
        }

        if (activeAssignment == null) {
            Map<String, Object> emptyStats = new HashMap<>();
            emptyStats.put("assignedWard", null);
            emptyStats.put("shiftLabel", null);
            emptyStats.put("patientsInWard", 0);
            emptyStats.put("bedsOccupied", 0);
            emptyStats.put("bedsTotal", 0);
            emptyStats.put("criticalPatientsCount", 0);
            emptyStats.put("pendingTasksCount", 0);
            emptyStats.put("role", realTimeRole);
            emptyStats.put("nurseCategory", realTimeRole);
            emptyStats.put("patientsInAssignedArea", new java.util.ArrayList<>());
            emptyStats.put("criticalAlerts", new java.util.ArrayList<>());
            emptyStats.put("recentWardActivity", new java.util.ArrayList<>());
            emptyStats.put("pendingItemsList", new java.util.ArrayList<>());
            return emptyStats;
        }

        String assignedWard = "Assigned Ward";
        String shiftLabel = "Active Shift";
        String role = realTimeRole;

        if (activeAssignment.getShift() != null) {
            shiftLabel = activeAssignment.getShift().getShiftLabel() != null ? activeAssignment.getShift().getShiftLabel() : "Active Shift";
            if (activeAssignment.getShift().getUnit() != null) {
                String unitName = activeAssignment.getShift().getUnit().getUnitName();
                if (unitName != null && unitName.contains(" (") && unitName.endsWith(")")) {
                    unitName = unitName.substring(0, unitName.indexOf(" (")).trim();
                }
                assignedWard = unitName;
            }
        }
        
        Map<String, Object> stats = new HashMap<>();
        stats.put("role", role);
        stats.put("nurseCategory", role);
        stats.put("shiftLabel", shiftLabel);
        stats.put("assignedWard", assignedWard);
        
        // 1. Patients in Ward (using NursePatientService for perfect consistency with Patient Care Hub)
        List<com.hms.Backend.nurse.dto.NursePatientResponseDto> assignedPatients = nursePatientService.getPatientsForNurse(nurseId);
        stats.put("patientsInWard", assignedPatients.size());
        
        // 2. Bed Status
        List<Bed> wardBeds = bedRepository.findByWardUnit(assignedWard);
        long tBeds = wardBeds.size();
        long oBeds = wardBeds.stream().filter(b -> AppConstants.STATUS_OCCUPIED.equalsIgnoreCase(b.getStatus())).count();
        stats.put("bedsOccupied", oBeds);
        stats.put("bedsTotal", tBeds);
        
        // 3. Patients In Assigned Area Detailed List
        List<Map<String, Object>> patientsList = new java.util.ArrayList<>();
        long criticalCount = 0;
        
        for (com.hms.Backend.nurse.dto.NursePatientResponseDto p : assignedPatients) {
            Map<String, Object> pMap = new HashMap<>();
            pMap.put("patientId", p.getPatientId());
            pMap.put("patientName", p.getPatientName());
            
            String roomDisplay = p.getRoom() != null ? p.getRoom() : "Not Assigned";
            if (p.getBed() != null && !p.getBed().isEmpty() && !roomDisplay.equals("Not Assigned")) {
                roomDisplay += "/" + p.getBed();
            }
            pMap.put("room", roomDisplay);
            pMap.put("diagnosis", p.getDiagnosis() != null ? p.getDiagnosis() : "Under Observation");
            pMap.put("ageGender", p.getAge() != null ? p.getAge() + " / " + p.getGender() : "N/A");
            pMap.put("lastVitals", p.getLastVitalsTime() != null ? p.getLastVitalsTime() : "N/A");
            pMap.put("status", p.getStatus());
            
            if (AppConstants.STATUS_CRITICAL.equalsIgnoreCase(p.getStatus())) {
                criticalCount++;
                pMap.put("alert", "Critical Vitals");
            } else {
                pMap.put("alert", null);
            }
            
            patientsList.add(pMap);
        }
        
        stats.put("patientsInAssignedArea", patientsList);
        stats.put("criticalPatientsCount", criticalCount);
        
        // 4. Critical Alerts strictly for this ward
        List<Map<String, Object>> criticalAlertsList = new java.util.ArrayList<>();
        for (Map<String, Object> pMap : patientsList) {
            if (pMap.get("alert") != null) {
                Map<String, Object> alert = new HashMap<>();
                alert.put("patientName", pMap.get("patientName"));
                alert.put("room", pMap.get("room"));
                alert.put("message", pMap.get("alert"));
                alert.put("minutesAgo", pMap.get("lastVitals"));
                criticalAlertsList.add(alert);
            }
        }
        stats.put("criticalAlerts", criticalAlertsList);
        
        // 5. Genuine Pending Items
        List<Map<String, Object>> pendingItemsList = new java.util.ArrayList<>();
        long pendingTasksCount = 0;
        
        // Example: Patients awaiting bed assignment
        long awaitingBedCount = assignedPatients.stream().filter(p -> p.getBed() == null || p.getBed().isEmpty()).count();
        if (awaitingBedCount > 0) {
            Map<String, Object> pi = new HashMap<>();
            pi.put("message", awaitingBedCount + " admitted patient(s) awaiting bed assignment");
            pendingItemsList.add(pi);
            pendingTasksCount += awaitingBedCount;
        }
        
        // Example: Discharges planned (status check)
        // System doesn't have explicit discharge request flag right now, so we keep to known facts.

        stats.put("pendingItemsList", pendingItemsList);
        stats.put("pendingTasksCount", pendingTasksCount);
        
        // 6. Recent Ward Activity (Genuine records)
        // We can sort ward patients by createdAt to show latest admissions.
        List<Map<String, Object>> recentActivity = new java.util.ArrayList<>();
        
        java.time.format.DateTimeFormatter timeFormatter = java.time.format.DateTimeFormatter.ofPattern("hh:mm a", java.util.Locale.ENGLISH);

        int count = 0;
        for (com.hms.Backend.nurse.dto.NursePatientResponseDto p : assignedPatients) {
            if (count >= 5) break;
            
            // Just placeholder for now as DTO lacks createdAt
            Map<String, Object> act = new HashMap<>();
            act.put("message", p.getPatientName() + " in care");
            act.put("time", java.time.LocalTime.now().format(timeFormatter));
            recentActivity.add(act);
            count++;
        }
        stats.put("recentWardActivity", recentActivity);
        
        return stats;
    }

    private Map<String, Object> getGlobalStats() {
        Map<String, Object> stats = new HashMap<>();
        stats.put("assignedWard", "Global View");
        stats.put("shiftLabel", "All Shifts");
        stats.put("patientsInWard", inpatientRepository.findByStatusNot(AppConstants.STATUS_DISCHARGED).size());
        stats.put("bedsOccupied", bedRepository.findAll().stream().filter(b -> AppConstants.STATUS_OCCUPIED.equalsIgnoreCase(b.getStatus())).count());
        stats.put("bedsTotal", bedRepository.findAll().size());
        stats.put("criticalPatientsCount", nurseVitalsRepository.countByStatus(AppConstants.STATUS_CRITICAL));
        stats.put("pendingTasksCount", 0);
        stats.put("role", "GLOBAL");
        stats.put("patientsInAssignedArea", new java.util.ArrayList<>());
        stats.put("criticalAlerts", new java.util.ArrayList<>());
        stats.put("recentWardActivity", new java.util.ArrayList<>());
        stats.put("pendingItemsList", new java.util.ArrayList<>());
        return stats;
    }

    public List<PatientAppointment> getAppointments(String nurseId) {
        if (nurseId == null || nurseId.isEmpty()) {
            return patientAppointmentRepository.findAll();
        }
        
        java.time.LocalDate today = java.time.LocalDate.now();
        List<com.hms.Backend.admin.model.OutpatientRoomAssignment> opdAssignments = 
                outpatientRoomAssignmentRepository.findByNurseIdAndAssignmentDate(nurseId, today);
                
        if (!opdAssignments.isEmpty()) {
            List<String> doctorNames = opdAssignments.stream().map(a -> a.getDoctorName()).collect(Collectors.toList());
            return patientAppointmentRepository.findByDoctorNameInAndAppointmentDate(doctorNames, today.toString());
        }
        
        return new java.util.ArrayList<>();
    }
}
