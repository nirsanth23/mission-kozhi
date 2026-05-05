package com.hms.Backend.nurse.service;

import com.hms.Backend.admin.model.Bed;
import com.hms.Backend.admin.repository.BedRepository;
import com.hms.Backend.nurse.repository.NurseVitalsRepository;
import com.hms.Backend.receptionist.repository.InpatientRepository;
import com.hms.Backend.receptionist.model.PatientAppointment;
import com.hms.Backend.receptionist.repository.PatientAppointmentRepository;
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
    private com.hms.Backend.admin.repository.NurseRoomAssignmentRepository nurseRoomAssignmentRepository;

    @Autowired
    private com.hms.Backend.admin.repository.OutpatientRoomAssignmentRepository outpatientRoomAssignmentRepository;

    @Autowired
    private com.hms.Backend.nurse.repository.NurseNotificationRepository nurseNotificationRepository;

    @Autowired
    private PatientAppointmentRepository patientAppointmentRepository;

    public Map<String, Object> getDashboardStats(String nurseId) {
        if (nurseId == null || nurseId.isEmpty() || AppConstants.STAFF_TYPE_ADMIN.equalsIgnoreCase(nurseId)) {
            return getGlobalStats();
        }

        java.time.LocalDate today = java.time.LocalDate.now();
        List<com.hms.Backend.admin.model.NurseRoomAssignment> assignments = 
                nurseRoomAssignmentRepository.findByNurseIdOnDate(nurseId, today);

        List<com.hms.Backend.admin.model.OutpatientRoomAssignment> opdAssignments = 
                outpatientRoomAssignmentRepository.findByNurseIdAndAssignmentDate(nurseId, today);

        if (assignments.isEmpty() && opdAssignments.isEmpty()) {
            Map<String, Object> emptyStats = new HashMap<>();
            emptyStats.put("patientsUnderCare", 0);
            emptyStats.put("myAssignedPatients", 0);
            emptyStats.put("pendingVitalUpdates", 0);
            emptyStats.put("bedOccupancyPercent", 0);
            emptyStats.put("urgentAlerts", 0);
            emptyStats.put("role", "IDLE_NURSE");
            emptyStats.put("dutyStatus", "No duty assigned for today");
            return emptyStats;
        }

        Map<String, Object> stats = new HashMap<>();
        
        // 1. Total Ward Patients (awareness of the whole ward if assigned to at least one room)
        long totalWardPatients = 0;
        if (!assignments.isEmpty()) {
            String ward = assignments.get(0).getWardUnit();
            totalWardPatients = inpatientRepository.findByWardAndStatusNot(ward, AppConstants.STATUS_DISCHARGED).size();
        }
        stats.put("patientsUnderCare", totalWardPatients);

        // 2. My Specific Assigned Patients
        long myAssignedPatients = 0;
        StringBuilder dutyDetails = new StringBuilder();
        
        if (!assignments.isEmpty()) {
            for (com.hms.Backend.admin.model.NurseRoomAssignment assignment : assignments) {
                myAssignedPatients += inpatientRepository.findByRoomAndStatusNot(assignment.getRoomNumber(), AppConstants.STATUS_DISCHARGED).size();
                dutyDetails.append(assignment.getWardUnit()).append(" (").append(assignment.getShiftLabel()).append("), ");
            }
        }
        
        // Outpatient Logic
        if (!opdAssignments.isEmpty()) {
            dutyDetails.append("OPD Units, ");
            // Count unique patients for assigned doctors today
            List<String> assignedDoctorIds = opdAssignments.stream().map(a -> a.getDoctorId()).collect(Collectors.toList());
            myAssignedPatients += patientAppointmentRepository.findByDoctorDoctorIdInAndAppointmentDate(assignedDoctorIds, today.toString()).size();
        }

        stats.put("myAssignedPatients", myAssignedPatients);
        stats.put("pendingVitalUpdates", Math.max(0, myAssignedPatients / AppConstants.PENDING_VITALS_DIVISOR)); 
        stats.put("bedOccupancyPercent", assignments.isEmpty() ? 0 : 100);
        stats.put("urgentAlerts", nurseVitalsRepository.countByStatus(AppConstants.STATUS_CRITICAL));
        stats.put("role", "ASSIGNED_NURSE");
        stats.put("dutyStatus", dutyDetails.length() > 2 ? dutyDetails.substring(0, dutyDetails.length() - 2) : "Assigned");

        // Fetch recent alerts (Notifications or Critical Vitals)
        List<com.hms.Backend.nurse.model.NurseNotification> notifications = nurseNotificationRepository.findByNurseIdOrderByCreatedAtDesc(nurseId);
        List<Map<String, Object>> recentAlerts = new java.util.ArrayList<>();

        if (!notifications.isEmpty()) {
            for (com.hms.Backend.nurse.model.NurseNotification n : notifications) {
                Map<String, Object> alert = new HashMap<>();
                alert.put("id", n.getId());
                alert.put("type", n.getIsCritical() != null && n.getIsCritical() ? "Critical" : "Warning");
                alert.put("patientName", "System");
                alert.put("message", n.getDetail());
                alert.put("createdAt", n.getCreatedAt());
                recentAlerts.add(alert);
            }
        } else {
            // Fallback: Show recent Critical Vitals as real alerts
            List<com.hms.Backend.nurse.model.NurseVitals> criticalVitals = nurseVitalsRepository.findTop5ByStatusOrderByRecordedAtDesc(AppConstants.STATUS_CRITICAL);
            for (com.hms.Backend.nurse.model.NurseVitals v : criticalVitals) {
                Map<String, Object> alert = new HashMap<>();
                alert.put("id", v.getId());
                alert.put("type", "Critical");
                
                String patientName = v.getPatientId();
                java.util.Optional<com.hms.Backend.receptionist.model.Inpatient> ip = inpatientRepository.findFirstByPatientIdAndStatusNotOrderByCreatedAtDesc(v.getPatientId(), AppConstants.STATUS_DISCHARGED);
                if (ip.isPresent()) {
                    patientName = ip.get().getPatientName();
                }
                
                alert.put("patientName", patientName);
                alert.put("message", "Critical Vitals: " + (v.getNotes() != null && !v.getNotes().isEmpty() ? v.getNotes() : "Check vitals immediately"));
                alert.put("createdAt", v.getRecordedAt());
                recentAlerts.add(alert);
            }
        }
        stats.put("recentAlerts", recentAlerts);

        return stats;
    }

    private Map<String, Object> getGlobalStats() {
        Map<String, Object> stats = new HashMap<>();

        // 1. Patients Under Care — count of all active inpatients
        long patientCount = inpatientRepository.findByStatusNot(AppConstants.STATUS_DISCHARGED).size();
        stats.put("patientsUnderCare", patientCount);

        // 2. Pending Vital Updates
        long pendingVitals = Math.max(0, patientCount - nurseVitalsRepository.countDistinctPatientIds());
        stats.put("pendingVitalUpdates", pendingVitals);

        // 3. Bed Occupancy Percentage
        List<Bed> allBeds = bedRepository.findAll();
        long totalBeds = allBeds.size();
        long occupiedBeds = allBeds.stream()
                .filter(b -> AppConstants.STATUS_OCCUPIED.equalsIgnoreCase(b.getStatus()))
                .count();
        int occupancyPercent = totalBeds > 0 ? (int) ((occupiedBeds * 100) / totalBeds) : 0;
        stats.put("bedOccupancyPercent", occupancyPercent);

        // 4. Urgent Tasks / Alerts
        long criticalCount = nurseVitalsRepository.countByStatus(AppConstants.STATUS_CRITICAL);
        stats.put("urgentAlerts", criticalCount);
        
        stats.put("role", "GLOBAL");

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
            List<String> doctorIds = opdAssignments.stream().map(a -> a.getDoctorId()).collect(Collectors.toList());
            return patientAppointmentRepository.findByDoctorDoctorIdInAndAppointmentDate(doctorIds, today.toString());
        }
        
        return new java.util.ArrayList<>();
    }
}

