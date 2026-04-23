package com.hms.Backend.receptionist.service;

import com.hms.Backend.admin.model.Bed;
import com.hms.Backend.admin.repository.BedRepository;
import com.hms.Backend.receptionist.model.Inpatient;
import com.hms.Backend.receptionist.repository.InpatientRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

@Service
public class InpatientService {

    @Autowired
    private InpatientRepository inpatientRepository;

    @Autowired
    private BedRepository bedRepository;

    public List<Inpatient> getAllInpatients() {
        return inpatientRepository.findAllByOrderByIdDesc();
    }

    public Optional<Inpatient> getInpatientById(Long id) {
        return inpatientRepository.findById(id);
    }

    @Transactional
    public Inpatient saveInpatient(Inpatient inpatient) {
        System.out.println("INTEGRATION_LOG: Saving inpatient " + inpatient.getPatientName() + " to Ward: [" + inpatient.getWard() + "], Room: [" + inpatient.getRoom() + "]");
        
        Inpatient saved = inpatientRepository.save(inpatient);
        
        // Update Bed status to Occupied
        try {
            String wardName = inpatient.getWard() != null ? inpatient.getWard().trim() : "";
            int bedNo = Integer.parseInt(inpatient.getRoom().trim());
            
            System.out.println("INTEGRATION_LOG: Searching for Bed in DB with Ward: " + wardName + " and Number: " + bedNo);
            
            Optional<Bed> bedOpt = bedRepository.findByWardUnitAndBedNumber(wardName, bedNo);
            
            if (bedOpt.isPresent()) {
                Bed bed = bedOpt.get();
                System.out.println("INTEGRATION_LOG: Found Bed ID " + bed.getId() + ". Updating status to Occupied.");
                bed.setStatus("Occupied");
                bed.setPatientName(inpatient.getPatientName());
                bedRepository.save(bed);
                System.out.println("INTEGRATION_LOG: Bed status updated successfully!");
            } else {
                System.out.println("INTEGRATION_LOG: WARNING! No matching Bed found in database for Ward: " + wardName + " and Number: " + bedNo);
                // Fallback search: try to find by number only in case of ward name mismatch
                List<Bed> allBeds = bedRepository.findAll();
                System.out.println("INTEGRATION_LOG: Total beds in DB: " + allBeds.size());
                for (Bed b : allBeds) {
                    if (b.getBedNumber() == bedNo && b.getWardUnit().equalsIgnoreCase(wardName)) {
                        System.out.println("INTEGRATION_LOG: Found bed via case-insensitive fallback. Updating...");
                        b.setStatus("Occupied");
                        b.setPatientName(inpatient.getPatientName());
                        bedRepository.save(b);
                        break;
                    }
                }
            }
        } catch (Exception e) {
            System.out.println("INTEGRATION_LOG: ERROR updating bed status: " + e.getMessage());
        }
        
        return saved;
    }

    @Transactional
    public Inpatient updateInpatient(Long id, Inpatient inpatientDetails) {
        Inpatient inpatient = inpatientRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Inpatient not found with id: " + id));

        inpatient.setPatientId(inpatientDetails.getPatientId());
        inpatient.setPatientName(inpatientDetails.getPatientName());
        inpatient.setDiagnosis(inpatientDetails.getDiagnosis());
        inpatient.setWard(inpatientDetails.getWard());
        inpatient.setRoom(inpatientDetails.getRoom());
        inpatient.setAdmissionDate(inpatientDetails.getAdmissionDate());
        inpatient.setDischargeDate(inpatientDetails.getDischargeDate());
        
        if (inpatientDetails.getTotalAmount() != null) {
            inpatient.setTotalAmount(inpatientDetails.getTotalAmount());
        }
        if (inpatientDetails.getPaymentStatus() != null) {
            inpatient.setPaymentStatus(inpatientDetails.getPaymentStatus());
        }

        Inpatient saved = inpatientRepository.save(inpatient);

        // Sync bed name
        try {
            String wardName = saved.getWard().trim();
            int bedNo = Integer.parseInt(saved.getRoom().trim());
            bedRepository.findByWardUnitAndBedNumber(wardName, bedNo)
                .ifPresent(bed -> {
                    bed.setPatientName(saved.getPatientName());
                    bedRepository.save(bed);
                });
        } catch (Exception ignored) {}

        return saved;
    }

    @Transactional
    public void deleteInpatient(Long id) {
        Optional<Inpatient> inpatientOpt = inpatientRepository.findById(id);
        if (inpatientOpt.isPresent()) {
            Inpatient inp = inpatientOpt.get();
            try {
                String wardName = inp.getWard().trim();
                int bedNo = Integer.parseInt(inp.getRoom().trim());
                bedRepository.findByWardUnitAndBedNumber(wardName, bedNo)
                    .ifPresent(bed -> {
                        bed.setStatus("Available");
                        bed.setPatientName(null);
                        bedRepository.save(bed);
                    });
            } catch (Exception ignored) {}
            
            inpatientRepository.deleteById(id);
        }
    }
}
