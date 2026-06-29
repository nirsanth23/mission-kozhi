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
    // This service manages patients who stay in wards and automatically handles bed availability.

    @Autowired
    private InpatientRepository inpatientRepository;

    @Autowired
    private BedRepository bedRepository;

    @Autowired
    private PatientCleanupService patientCleanupService;

    @Autowired
    @org.springframework.context.annotation.Lazy
    private InpatientBillingService inpatientBillingService;

    public List<Inpatient> getAllInpatients() {
        // Perform cleanup before fetching to ensure data integrity
        patientCleanupService.autoDischargeExpiredAdmissions();
        
        // Return only admitted patients for the active list
        return inpatientRepository.findByStatusNot("DISCHARGED");
    }

    public Optional<Inpatient> getInpatientById(Long id) {
        return inpatientRepository.findById(id);
    }

    // Admit a new patient. This also automatically marks their bed as "Occupied".
    @Transactional
    public Inpatient saveInpatient(Inpatient inpatient) {
        System.out.println("INTEGRATION_LOG: Saving inpatient " + inpatient.getPatientName() + " to Ward: [" + inpatient.getWard() + "], Room: [" + inpatient.getRoom() + "]");
        
        Inpatient saved = inpatientRepository.save(inpatient);
        
        // Update Bed status to Occupied
        updateBedStatus(saved.getWard(), saved.getRoom(), "Occupied", saved.getPatientName());
        
        return saved;
    }

    // Update admission info. If the bed is changed, it frees the old bed and occupies the new one.
    @Transactional
    public Inpatient updateInpatient(Long id, Inpatient inpatientDetails) {
        Inpatient existing = inpatientRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Inpatient not found with id: " + id));

        String oldWard = existing.getWard();
        String oldRoom = existing.getRoom();
        String newWard = inpatientDetails.getWard();
        String newRoom = inpatientDetails.getRoom();

        boolean bedChanged = oldWard != null && oldRoom != null && 
                            (!oldWard.equals(newWard) || !oldRoom.equals(newRoom));

        if (bedChanged) {
            System.out.println("INTEGRATION_LOG: Patient transfer detected. Freeing Ward: " + oldWard + ", Room: " + oldRoom);
            updateBedStatus(oldWard, oldRoom, "Available", null);
        }

        existing.setPatientId(inpatientDetails.getPatientId());
        existing.setPatientName(inpatientDetails.getPatientName());
        existing.setDoctorName(inpatientDetails.getDoctorName());
        existing.setDiagnosis(inpatientDetails.getDiagnosis());
        existing.setWard(newWard);
        existing.setRoom(newRoom);
        existing.setAdmissionDate(inpatientDetails.getAdmissionDate());
        existing.setDischargeDate(inpatientDetails.getDischargeDate());
        
        if (inpatientDetails.getTotalAmount() != null) {
            existing.setTotalAmount(inpatientDetails.getTotalAmount());
        }
        if (inpatientDetails.getPaymentStatus() != null) {
            existing.setPaymentStatus(inpatientDetails.getPaymentStatus());
        }

        Inpatient saved = inpatientRepository.save(existing);

        // Occupy new bed
        updateBedStatus(newWard, newRoom, "Occupied", saved.getPatientName());

        return saved;
    }

    // Delete an inpatient record and make their bed "Available" again.
    @Transactional
    public void deleteInpatient(Long id) {
        Optional<Inpatient> inpatientOpt = inpatientRepository.findById(id);
        if (inpatientOpt.isPresent()) {
            Inpatient inp = inpatientOpt.get();
            System.out.println("INTEGRATION_LOG: Deleting Inpatient ID: " + id + ". Freeing Bed: Ward [" + inp.getWard() + "], Room [" + inp.getRoom() + "]");
            
            updateBedStatus(inp.getWard(), inp.getRoom(), "Available", null);
            
            inpatientRepository.deleteById(id);
            System.out.println("INTEGRATION_LOG: Inpatient record deleted successfully.");
        }
    }

    // Discharge a patient from the hospital and free up their bed.
    @Transactional
    public Inpatient dischargeInpatient(Long id) {
        Inpatient existing = inpatientRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Inpatient not found with id: " + id));

        System.out.println("INTEGRATION_LOG: Discharging Inpatient ID: " + id + ". Freeing Bed: Ward [" + existing.getWard() + "], Room [" + existing.getRoom() + "]");
        
        existing.setStatus("DISCHARGED");
        existing.setDischargeDate(java.time.LocalDate.now().toString());
        
        // Free the bed
        updateBedStatus(existing.getWard(), existing.getRoom(), "Available", null);
        
        Inpatient saved = inpatientRepository.save(existing);
        
        try {
            inpatientBillingService.createBillingRecord(saved);
            System.out.println("INTEGRATION_LOG: Auto-generated inpatient billing record for patient " + existing.getPatientName());
        } catch (Exception e) {
            System.out.println("INTEGRATION_LOG: ERROR generating inpatient billing: " + e.getMessage());
        }
        
        return saved;
    }

    @Transactional
    public Inpatient reAdmitInpatient(Long id) {
        Inpatient existing = inpatientRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Inpatient not found with id: " + id));

        System.out.println("INTEGRATION_LOG: Re-admitting Inpatient ID: " + id + ". Occupying Bed: Ward [" + existing.getWard() + "], Room [" + existing.getRoom() + "]");
        
        existing.setStatus("ADMITTED");
        existing.setDischargeDate(null);
        
        // Re-occupy the bed
        updateBedStatus(existing.getWard(), existing.getRoom(), "Occupied", existing.getPatientName());
        
        return inpatientRepository.save(existing);
    }

    @Transactional
    public Inpatient updatePaymentStatus(Long id, String paymentStatus, java.math.BigDecimal totalAmount) {
        Inpatient existing = inpatientRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Inpatient not found with id: " + id));
        if (paymentStatus != null) {
            existing.setPaymentStatus(paymentStatus);
        }
        if (totalAmount != null) {
            existing.setTotalAmount(totalAmount);
        }
        return inpatientRepository.save(existing);
    }

    /**
     * Updates the status of a bed in a ward robustly.
     */
    // Private helper to find a bed and change its status (Occupied or Available).
    private void updateBedStatus(String ward, String room, String status, String patientName) {
        if (ward == null || room == null) return;
        
        try {
            String wardName = ward.trim();
            int bedNo = Integer.parseInt(room.trim());
            
            Optional<Bed> bedOpt = bedRepository.findByWardUnitAndBedNumber(wardName, bedNo);
            
            if (!bedOpt.isPresent()) {
                // Case-insensitive fallback
                List<Bed> allBeds = bedRepository.findAll();
                for (Bed b : allBeds) {
                    if (b.getBedNumber() == bedNo && b.getWardUnit().equalsIgnoreCase(wardName)) {
                        bedOpt = Optional.of(b);
                        break;
                    }
                }
            }

            if (bedOpt.isPresent()) {
                Bed bed = bedOpt.get();
                System.out.println("INTEGRATION_LOG: Updating Bed " + bed.getWardUnit() + " #" + bed.getBedNumber() + " -> Status: " + status + ", Patient: " + patientName);
                bed.setStatus(status);
                bed.setPatientName(patientName);
                bedRepository.save(bed);
            } else {
                System.out.println("INTEGRATION_LOG: WARNING! No matching Bed found for Ward: [" + wardName + "] and Room: [" + room + "]");
            }
        } catch (Exception e) {
            System.out.println("INTEGRATION_LOG: ERROR in updateBedStatus: " + e.getMessage());
        }
    }

    @Transactional
    public Inpatient updateDischargeDate(Long id, String dischargeDate) {
        Inpatient existing = inpatientRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Inpatient not found with id: " + id));
        existing.setDischargeDate(dischargeDate);
        return inpatientRepository.save(existing);
    }
}
