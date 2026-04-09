package com.hms.Backend.receptionist.service;

import com.hms.Backend.receptionist.model.Inpatient;
import com.hms.Backend.receptionist.repository.InpatientRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class InpatientService {

    @Autowired
    private InpatientRepository inpatientRepository;

    public List<Inpatient> getAllInpatients() {
        return inpatientRepository.findAllByOrderByIdDesc();
    }

    public Optional<Inpatient> getInpatientById(Long id) {
        return inpatientRepository.findById(id);
    }

    public Inpatient saveInpatient(Inpatient inpatient) {
        return inpatientRepository.save(inpatient);
    }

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

        return inpatientRepository.save(inpatient);
    }

    public void deleteInpatient(Long id) {
        inpatientRepository.deleteById(id);
    }
}
