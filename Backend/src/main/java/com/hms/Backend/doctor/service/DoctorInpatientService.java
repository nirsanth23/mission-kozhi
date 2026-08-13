package com.hms.Backend.doctor.service;

import com.hms.Backend.doctor.model.DoctorInpatient;
import com.hms.Backend.doctor.model.DischargedPatient;
import com.hms.Backend.doctor.model.InpatientHistory;
import com.hms.Backend.doctor.repository.DoctorInpatientRepository;
import com.hms.Backend.doctor.repository.DischargedPatientRepository;
import com.hms.Backend.doctor.repository.InpatientHistoryRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;

import java.util.Optional;

@Service
public class DoctorInpatientService {

    @Autowired
    private DoctorInpatientRepository repository;

    @Autowired
    private DischargedPatientRepository dischargedPatientRepository;

    @Autowired
    private InpatientHistoryRepository historyRepository;

    @Transactional
    public DoctorInpatient admitPatient(DoctorInpatient inpatient) {
        // If an active admission already exists, update the ward/bed instead of creating a new row
        Optional<DoctorInpatient> existingAdmissionOpt = repository.findFirstByPatientIdAndStatusOrderByIdDesc(inpatient.getPatientId(), "In Ward");
        
        DoctorInpatient savedAdmission;
        
        if (existingAdmissionOpt.isPresent()) {
            // Update the existing admission to move to the new ward
            DoctorInpatient existingAdmission = existingAdmissionOpt.get();
            String oldWard = existingAdmission.getWard();
            String oldBed = existingAdmission.getBed();
            existingAdmission.setWard(inpatient.getWard());
            existingAdmission.setBed(null); // Clear the bed so nurses can assign a new one
            existingAdmission.setDiagnosis(inpatient.getDiagnosis());
            // Optionally update the doctor details as well if needed
            existingAdmission.setDoctorId(inpatient.getDoctorId());
            existingAdmission.setDoctorName(inpatient.getDoctorName());
            savedAdmission = repository.save(existingAdmission);
            
            // Log History for Move
            InpatientHistory history = new InpatientHistory();
            history.setPatientId(savedAdmission.getPatientId());
            history.setActionType("MOVED");
            history.setDescription("Moved from " + (oldWard != null ? oldWard : "Unknown") + " to " + savedAdmission.getWard());
            history.setVisitId(inpatient.getVisitId());
            history.setPreviousWard(oldWard);
            history.setPreviousBed(oldBed);
            historyRepository.save(history);
            
            return savedAdmission;
        }

        // New admission logic
        if (inpatient.getAdmissionDate() == null || inpatient.getAdmissionDate().isEmpty()) {
            inpatient.setAdmissionDate(LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss")));
        }
        if (inpatient.getStatus() == null || inpatient.getStatus().isEmpty()) {
            inpatient.setStatus("In Ward");
        }
        savedAdmission = repository.save(inpatient);
        
        // Log History for Admit
        InpatientHistory history = new InpatientHistory();
        history.setPatientId(savedAdmission.getPatientId());
        history.setActionType("ADMITTED");
        history.setDescription("Admitted to " + savedAdmission.getWard());
        history.setVisitId(inpatient.getVisitId());
        historyRepository.save(history);
        
        return savedAdmission;
    }

    @Transactional
    public DoctorInpatient dischargePatient(String patientId, Long visitId) {
        Optional<DoctorInpatient> existingAdmissionOpt = repository.findFirstByPatientIdAndStatusOrderByIdDesc(patientId, "In Ward");
        
        if (existingAdmissionOpt.isPresent()) {
            DoctorInpatient existingAdmission = existingAdmissionOpt.get();
            
            // 1. Create DischargedPatient record
            DischargedPatient discharged = new DischargedPatient();
            discharged.setPatientId(existingAdmission.getPatientId());
            discharged.setPatientName(existingAdmission.getPatientName());
            discharged.setWard(existingAdmission.getWard());
            discharged.setBed(existingAdmission.getBed());
            discharged.setDiagnosis(existingAdmission.getDiagnosis());
            discharged.setAdmissionDate(existingAdmission.getAdmissionDate());
            discharged.setDischargeDate(LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss")));
            discharged.setDoctorId(existingAdmission.getDoctorId());
            discharged.setDoctorName(existingAdmission.getDoctorName());
            
            dischargedPatientRepository.save(discharged);
            
            // 2. Delete from active inpatients table
            repository.delete(existingAdmission);
            
            // 3. Log History for Discharge
            InpatientHistory history = new InpatientHistory();
            history.setPatientId(existingAdmission.getPatientId());
            history.setActionType("DISCHARGED");
            history.setDescription("Discharged from " + existingAdmission.getWard());
            history.setVisitId(visitId);
            historyRepository.save(history);
            
            return existingAdmission; // returning for controller response
        }
        throw new RuntimeException("No active admission found for patient " + patientId);
    }
}

