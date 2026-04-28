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
    private PatientAppointmentRepository appointmentRepository;

    public Map<String, Object> getDashboardStats(String nurseId) {
        Map<String, Object> stats = new HashMap<>();
        
        if (nurseId == null || nurseId.isEmpty()) {
            return getGlobalStats();
        }

        java.time.LocalDate today = java.time.LocalDate.now();
        
        // Find Nurse Room Assignments (Inpatient)
        List<com.hms.Backend.admin.model.NurseRoomAssignment> inpatientAssignments = 
                nurseRoomAssignmentRepository.findByNurseIdAndAssignmentDate(nurseId, today);
                
        // Find Outpatient Assignments (OPD)
        List<com.hms.Backend.admin.model.OutpatientRoomAssignment> opdAssignments = 
                outpatientRoomAssignmentRepository.findByNurseIdAndAssignmentDate(nurseId, today);

        if (!opdAssignments.isEmpty()) {
            // OPD Nurse Context
            stats.put("role", "OPD");
            stats.put("doctorId", opdAssignments.get(0).getDoctorId());
            stats.put("doctorName", opdAssignments.get(0).getDoctorName());
            stats.put("patientsUnderCare", 0);
            stats.put("pendingVitalUpdates", 0);
            stats.put("bedOccupancyPercent", 0);
            stats.put("urgentAlerts", 0);
        } else if (!inpatientAssignments.isEmpty()) {
            // Inpatient Nurse Context
            stats.put("role", "INPATIENT");
            
            List<String> assignedRooms = inpatientAssignments.stream()
                .map(com.hms.Backend.admin.model.NurseRoomAssignment::getRoomNumber)
                .toList();
                
            List<Bed> allBeds = bedRepository.findAll();
            List<Bed> myBeds = allBeds.stream()
                .filter(b -> assignedRooms.contains(String.valueOf(b.getBedNumber())))
                .toList();

            long patientCount = myBeds.stream().filter(b -> "Occupied".equalsIgnoreCase(b.getStatus())).count();
            stats.put("patientsUnderCare", patientCount);
            
            List<String> myPatientIds = myBeds.stream()
                .filter(b -> "Occupied".equalsIgnoreCase(b.getStatus()))
                .map(Bed::getPatientName) // Usually patientId is needed, but we'll use name for now
                .toList();
                
            long pendingVitals = Math.max(0, patientCount - nurseVitalsRepository.countDistinctPatientIds());
            stats.put("pendingVitalUpdates", pendingVitals);

            long occupiedBeds = patientCount;
            int occupancyPercent = myBeds.isEmpty() ? 0 : (int) ((occupiedBeds * 100) / myBeds.size());
            stats.put("bedOccupancyPercent", occupancyPercent);

            long criticalCount = nurseVitalsRepository.countByStatus("Critical");
            stats.put("urgentAlerts", criticalCount);
        } else {
            // No assignment today
            stats.put("role", "UNASSIGNED");
            stats.put("patientsUnderCare", 0);
            stats.put("pendingVitalUpdates", 0);
            stats.put("bedOccupancyPercent", 0);
            stats.put("urgentAlerts", 0);
        }

        return stats;
    }

    private Map<String, Object> getGlobalStats() {
        Map<String, Object> stats = new HashMap<>();

        // 1. Patients Under Care — count of all inpatient admissions
        long patientCount = inpatientRepository.count();
        stats.put("patientsUnderCare", patientCount);

        // 2. Pending Vital Updates — inpatients without any vitals recorded
        long totalInpatients = inpatientRepository.count();
        long withVitals = nurseVitalsRepository.countDistinctPatientIds();
        long pendingVitals = Math.max(0, totalInpatients - withVitals);
        stats.put("pendingVitalUpdates", pendingVitals);

        // 3. Bed Occupancy Percentage
        List<Bed> allBeds = bedRepository.findAll();
        long totalBeds = allBeds.size();
        long occupiedBeds = allBeds.stream()
                .filter(b -> "Occupied".equalsIgnoreCase(b.getStatus()))
                .count();
        int occupancyPercent = totalBeds > 0 ? (int) ((occupiedBeds * 100) / totalBeds) : 0;
        stats.put("bedOccupancyPercent", occupancyPercent);

        // 4. Urgent Tasks / Alerts — for now, count of critical patients
        long criticalCount = nurseVitalsRepository.countByStatus("Critical");
        stats.put("urgentAlerts", criticalCount);
        
        stats.put("role", "GLOBAL");

        return stats;
    }

    public List<PatientAppointment> getAppointments(String nurseId) {
        if (nurseId == null || nurseId.isEmpty()) {
            return appointmentRepository.findAll();
        }
        
        java.time.LocalDate today = java.time.LocalDate.now();
        List<com.hms.Backend.admin.model.OutpatientRoomAssignment> opdAssignments = 
                outpatientRoomAssignmentRepository.findByNurseIdAndAssignmentDate(nurseId, today);
                
        if (!opdAssignments.isEmpty()) {
            String doctorId = opdAssignments.get(0).getDoctorId();
            return appointmentRepository.findByDoctorDoctorIdOrderByAppointmentDateAscAppointmentTimeAsc(doctorId);
        }
        
        return new java.util.ArrayList<>();
    }
}

