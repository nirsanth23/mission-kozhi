package com.hms.Backend.receptionist.service;

import com.hms.Backend.admin.model.Bed;
import com.hms.Backend.admin.repository.BedRepository;
import com.hms.Backend.receptionist.model.Inpatient;
import com.hms.Backend.receptionist.repository.InpatientRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Service
public class PatientCleanupService {

    @Autowired
    private InpatientRepository inpatientRepository;

    @Autowired
    private BedRepository bedRepository;

    /**
     * Runs every 1 minute to check for patients who should have been discharged.
     */
    @Scheduled(fixedRate = 60000) // 1 minute
    @Transactional
    public void autoDischargeExpiredAdmissions() {
        System.out.println("CLEANUP_LOG: Starting auto-discharge check at " + java.time.LocalDateTime.now());
        
        String todayStr = LocalDate.now().toString();
        
        // Find all admitted patients who have a discharge date in the past
        List<Inpatient> admittedPatients = inpatientRepository.findByStatusNot("DISCHARGED");
        
        int count = 0;
        for (Inpatient ip : admittedPatients) {
            String dischargeDate = ip.getDischargeDate();
            
            // If discharge date is set and is before today
            if (dischargeDate != null && !dischargeDate.isEmpty() && dischargeDate.compareTo(todayStr) < 0) {
                System.out.println("CLEANUP_LOG: Auto-discharging patient " + ip.getPatientName() + " (Expired date: " + dischargeDate + ")");
                
                ip.setStatus("DISCHARGED");
                inpatientRepository.save(ip);
                
                // Free the bed
                updateBedStatus(ip.getWard(), ip.getRoom(), "Available", null);
                count++;
            }
        }
        
        if (count > 0) {
            System.out.println("CLEANUP_LOG: Successfully auto-discharged " + count + " patients.");
        } else {
            System.out.println("CLEANUP_LOG: No expired admissions found.");
        }
    }

    private void updateBedStatus(String ward, String room, String status, String patientName) {
        if (ward == null || room == null) return;
        try {
            String wardName = ward.trim();
            int bedNo = Integer.parseInt(room.trim());
            Optional<Bed> bedOpt = bedRepository.findByWardUnitAndBedNumber(wardName, bedNo);
            
            if (bedOpt.isPresent()) {
                Bed bed = bedOpt.get();
                bed.setStatus(status);
                bed.setPatientName(patientName);
                bedRepository.save(bed);
            }
        } catch (Exception e) {
            System.err.println("CLEANUP_LOG: Error updating bed status: " + e.getMessage());
        }
    }
}
