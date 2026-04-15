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

    public Map<String, Object> getDashboardStats() {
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
        // Using findAll + stream filter to avoid modifying Admin's BedRepository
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

        return stats;
    }
}

