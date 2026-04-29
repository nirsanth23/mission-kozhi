package com.hms.Backend.nurse.service;

import com.hms.Backend.admin.model.Bed;
import com.hms.Backend.admin.repository.BedRepository;
import com.hms.Backend.nurse.repository.NurseVitalsRepository;
import com.hms.Backend.receptionist.repository.InpatientRepository;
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
    private com.hms.Backend.appointments.repository.AppointmentRepository appointmentRepository;

    public Map<String, Object> getDashboardStats(String nurseId) {
        return getGlobalStats();
    }

    private Map<String, Object> getGlobalStats() {
        Map<String, Object> stats = new HashMap<>();

        // 1. Patients Under Care — count of all active inpatients
        long patientCount = inpatientRepository.findByStatusNot("DISCHARGED").size();
        stats.put("patientsUnderCare", patientCount);

        // 2. Pending Vital Updates
        long pendingVitals = Math.max(0, patientCount - nurseVitalsRepository.countDistinctPatientIds());
        stats.put("pendingVitalUpdates", pendingVitals);

        // 3. Bed Occupancy Percentage
        List<Bed> allBeds = bedRepository.findAll();
        long totalBeds = allBeds.size();
        long occupiedBeds = allBeds.stream()
                .filter(b -> "Occupied".equalsIgnoreCase(b.getStatus()))
                .count();
        int occupancyPercent = totalBeds > 0 ? (int) ((occupiedBeds * 100) / totalBeds) : 0;
        stats.put("bedOccupancyPercent", occupancyPercent);

        // 4. Urgent Tasks / Alerts
        long criticalCount = nurseVitalsRepository.countByStatus("Critical");
        stats.put("urgentAlerts", criticalCount);
        
        stats.put("role", "GLOBAL");

        return stats;
    }

    public List<com.hms.Backend.appointments.model.Appointment> getAppointments(String nurseId) {
        return appointmentRepository.findAll();
    }
}

