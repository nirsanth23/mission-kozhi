package com.hms.Backend.receptionist.service;

import com.hms.Backend.admin.model.Bed;
import com.hms.Backend.admin.repository.BedRepository;
import com.hms.Backend.receptionist.model.Emergency;
import com.hms.Backend.receptionist.repository.EmergencyRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

@Service
public class EmergencyService {

    @Autowired
    private EmergencyRepository emergencyRepository;

    @Autowired
    private BedRepository bedRepository;

    /**
     * Creates an emergency record and marks the associated bed in the Trauma Unit as occupied.
     */
    @Transactional
    public Emergency createEmergency(Emergency emergency) {
        Emergency saved = emergencyRepository.save(emergency);

        // Update Bed status if bed number is specified
        if (emergency.getBedNumber() != null && !emergency.getBedNumber().isEmpty()) {
            try {
                // Parse bed number integer from string (e.g. "B-01" -> 1, "B-12" -> 12)
                int num = Integer.parseInt(emergency.getBedNumber().replaceAll("[^0-9]", ""));
                
                Optional<Bed> bedOpt = bedRepository.findByWardUnitAndBedNumber("Trauma Unit", num);
                if (bedOpt.isPresent()) {
                    Bed bed = bedOpt.get();
                    bed.setStatus("Occupied");
                    bed.setPatientName(emergency.getPatientName());
                    bed.setDoctorName(emergency.getDoctorName());
                    bedRepository.save(bed);
                    System.out.println("Emergency Integration: Bed " + num + " in Trauma Unit marked as Occupied.");
                } else {
                    System.out.println("Emergency Integration Warning: Bed " + num + " in Trauma Unit not found.");
                }
            } catch (Exception e) {
                System.err.println("Emergency Integration Error updating bed occupancy status: " + e.getMessage());
            }
        }
        return saved;
    }

    public List<Emergency> getAll() {
        return emergencyRepository.findAll();
    }

    @Transactional
    public Emergency updateEmergency(Long id, Emergency details) {
        Optional<Emergency> opt = emergencyRepository.findById(id);
        if (opt.isPresent()) {
            Emergency existing = opt.get();
            if (details.getBedNumber() != null) existing.setBedNumber(details.getBedNumber());
            if (details.getDoctorName() != null) existing.setDoctorName(details.getDoctorName());
            if (details.getStatus() != null) existing.setStatus(details.getStatus());
            if (details.getPatientName() != null) existing.setPatientName(details.getPatientName());
            if (details.getPrimaryComplaint() != null) existing.setPrimaryComplaint(details.getPrimaryComplaint());
            if (details.getTriageCategory() != null) existing.setTriageCategory(details.getTriageCategory());
            Emergency saved = emergencyRepository.save(existing);

            // Mark bed occupied
            if (saved.getBedNumber() != null && !saved.getBedNumber().isEmpty()) {
                try {
                    int num = Integer.parseInt(saved.getBedNumber().replaceAll("[^0-9]", ""));
                    Optional<Bed> bedOpt = bedRepository.findByWardUnitAndBedNumber("Trauma Unit", num);
                    if (bedOpt.isPresent()) {
                        Bed bed = bedOpt.get();
                        bed.setStatus("Occupied");
                        bed.setPatientName(saved.getPatientName());
                        bed.setDoctorName(saved.getDoctorName());
                        bedRepository.save(bed);
                        System.out.println("Emergency Integration: Bed " + num + " in Trauma Unit occupied by " + saved.getPatientName());
                    }
                } catch (Exception e) {
                    System.err.println("Error occupying bed in update: " + e.getMessage());
                }
            }
            return saved;
        }
        throw new RuntimeException("Emergency record not found with id " + id);
    }

    @Transactional
    public void deleteEmergency(Long id) {
        Optional<Emergency> opt = emergencyRepository.findById(id);
        if (opt.isPresent()) {
            Emergency emergency = opt.get();
            if (emergency.getBedNumber() != null && !emergency.getBedNumber().isEmpty()) {
                try {
                    int num = Integer.parseInt(emergency.getBedNumber().replaceAll("[^0-9]", ""));
                    Optional<Bed> bedOpt = bedRepository.findByWardUnitAndBedNumber("Trauma Unit", num);
                    if (bedOpt.isPresent()) {
                        Bed bed = bedOpt.get();
                        bed.setStatus("Available");
                        bed.setPatientName(null);
                        bed.setDoctorName(null);
                        bedRepository.save(bed);
                    }
                } catch (Exception e) {
                    System.err.println("Error freeing bed on delete: " + e.getMessage());
                }
            }
            emergencyRepository.deleteById(id);
        } else {
            throw new RuntimeException("Emergency record not found with id " + id);
        }
    }
}
