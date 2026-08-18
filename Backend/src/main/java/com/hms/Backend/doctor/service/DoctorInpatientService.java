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
import com.hms.Backend.admin.model.Doctor;
import com.hms.Backend.admin.repository.DoctorRepository;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import com.hms.Backend.doctor.model.PatientVisit;
import com.hms.Backend.doctor.repository.PatientVisitRepository;
import com.hms.Backend.receptionist.model.PatientRegistration;
import com.hms.Backend.receptionist.repository.PatientRegistrationRepository;

@Service
public class DoctorInpatientService {

    @Autowired
    private DoctorInpatientRepository repository;

    @Autowired
    private DoctorRepository doctorRepository;

    @Autowired
    private com.hms.Backend.admin.repository.BedRepository bedRepository;

    private Doctor resolveCurrentDoctor() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication != null && authentication.isAuthenticated()
            && authentication.getName() != null
            && !"anonymousUser".equalsIgnoreCase(authentication.getName())) {
            String username = authentication.getName().trim();

            return doctorRepository.findByDoctorId(username)
                .or(() -> doctorRepository.findByEmailIgnoreCase(username))
                .orElse(null);
        }

        return null;
    }

    @Autowired
    private PatientVisitRepository visitRepository;

    @Autowired
    private PatientRegistrationRepository patientRegistrationRepository;

    public String getLastConsultationTime(String patientId) {
        java.util.List<PatientVisit> visits = visitRepository.findByPatientCodeOrderByVisitDateDesc(patientId);
        for (PatientVisit v : visits) {
            if ("completed".equalsIgnoreCase(v.getStatus()) || "saved".equalsIgnoreCase(v.getStatus())) {
                if (v.getVisitDate() != null) {
                    return v.getVisitDate().format(java.time.format.DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm"));
                } else if (v.getCreatedAt() != null) {
                    return v.getCreatedAt().format(java.time.format.DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm"));
                }
            }
        }
        return "N/A";
    }

    public String getLastConsultationDesc(String patientId) {
        java.util.List<PatientVisit> visits = visitRepository.findByPatientCodeOrderByVisitDateDesc(patientId);
        for (PatientVisit v : visits) {
            if ("completed".equalsIgnoreCase(v.getStatus()) || "saved".equalsIgnoreCase(v.getStatus())) {
                return "General Check Up";
            }
        }
        return "Admitted to Ward";
    }

    public java.util.List<DoctorInpatient> getActiveInpatientsByDoctor(String doctorId) {
        return repository.findByDoctorId(doctorId);
    }

    @Autowired
    private DischargedPatientRepository dischargedPatientRepository;

    @Autowired
    private InpatientHistoryRepository historyRepository;

    @Autowired
    @org.springframework.context.annotation.Lazy
    private com.hms.Backend.receptionist.service.InpatientBillingService inpatientBillingService;

    @Autowired
    private com.hms.Backend.receptionist.repository.InpatientBillingRepository inpatientBillingRepository;

    @Transactional
    public DoctorInpatient admitPatient(DoctorInpatient inpatient) {
        Doctor currentDoc = resolveCurrentDoctor();
        // If an active admission already exists, update the ward/bed instead of creating a new row
        Optional<DoctorInpatient> existingAdmissionOpt = repository.findFirstByPatientIdAndStatusOrderByIdDesc(inpatient.getPatientId(), "In Ward");
        
        DoctorInpatient savedAdmission;
        
        String resolvedPatientName = inpatient.getPatientName();
        Optional<PatientRegistration> regOpt = patientRegistrationRepository.findByPatientId(inpatient.getPatientId());
        if (regOpt.isPresent()) {
            resolvedPatientName = regOpt.get().getName();
        }

        if (existingAdmissionOpt.isPresent()) {
            // Update the existing admission to move to the new ward
            DoctorInpatient existingAdmission = existingAdmissionOpt.get();
            String oldWard = existingAdmission.getWard();
            String oldBed = existingAdmission.getBed();
            existingAdmission.setWard(inpatient.getWard());
            existingAdmission.setBed(null); // Clear the bed so nurses can assign a new one
            existingAdmission.setDiagnosis(inpatient.getDiagnosis());
            existingAdmission.setPatientName(resolvedPatientName);
            if (currentDoc != null) {
                existingAdmission.setDoctorId(currentDoc.getDoctorId());
                existingAdmission.setDoctorName(currentDoc.getName());
            } else {
                existingAdmission.setDoctorId(inpatient.getDoctorId());
                existingAdmission.setDoctorName(inpatient.getDoctorName());
            }
            savedAdmission = repository.save(existingAdmission);
            
            // Log History for Move
            InpatientHistory history = new InpatientHistory();
            history.setPatientId(savedAdmission.getPatientId());
            history.setPatientName(resolvedPatientName);
            history.setActionType("MOVED");
            history.setDescription("Moved from " + (oldWard != null ? oldWard : "Unknown") + " to " + savedAdmission.getWard());
            history.setVisitId(inpatient.getVisitId());
            history.setPreviousWard(oldWard);
            history.setPreviousBed(oldBed);
            if (currentDoc != null) {
                history.setAdmitDoctorId(currentDoc.getDoctorId());
                history.setAdmitDoctorName(currentDoc.getName());
            } else {
                history.setAdmitDoctorId(savedAdmission.getDoctorId());
                history.setAdmitDoctorName(savedAdmission.getDoctorName());
            }
            historyRepository.save(history);
            
            try {
                inpatientBillingService.syncNurseServicesToBilling(savedAdmission.getPatientId());
            } catch (Exception e) {
                System.err.println("Error syncing multi-ward billing on move: " + e.getMessage());
            }

            return savedAdmission;
        }

        // New admission logic
        inpatient.setPatientName(resolvedPatientName);
        if (currentDoc != null) {
            inpatient.setDoctorId(currentDoc.getDoctorId());
            inpatient.setDoctorName(currentDoc.getName());
        }
        if (inpatient.getAdmissionDate() == null || inpatient.getAdmissionDate().trim().isEmpty()) {
            inpatient.setAdmissionDate(LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss")));
        } else if (inpatient.getAdmissionDate().trim().length() <= 10) {
            inpatient.setAdmissionDate(inpatient.getAdmissionDate().trim() + " " + LocalDateTime.now().format(DateTimeFormatter.ofPattern("HH:mm:ss")));
        }
        if (inpatient.getStatus() == null || inpatient.getStatus().isEmpty()) {
            inpatient.setStatus("In Ward");
        }
        savedAdmission = repository.save(inpatient);
        
        // Log History for Admit
        InpatientHistory history = new InpatientHistory();
        history.setPatientId(savedAdmission.getPatientId());
        history.setPatientName(resolvedPatientName);
        history.setActionType("ADMITTED");
        String reasonStr = (savedAdmission.getDiagnosis() != null && !savedAdmission.getDiagnosis().isEmpty()) ? " (Reason: " + savedAdmission.getDiagnosis() + ")" : "";
        history.setDescription("Admitted to " + savedAdmission.getWard() + reasonStr);
        history.setVisitId(inpatient.getVisitId());
        if (currentDoc != null) {
            history.setAdmitDoctorId(currentDoc.getDoctorId());
            history.setAdmitDoctorName(currentDoc.getName());
        } else {
            history.setAdmitDoctorId(savedAdmission.getDoctorId());
            history.setAdmitDoctorName(savedAdmission.getDoctorName());
        }
        historyRepository.save(history);
        
        try {
            inpatientBillingService.createBillingOnAdmit(
                savedAdmission.getPatientId(),
                savedAdmission.getPatientName(),
                savedAdmission.getDoctorName() != null ? savedAdmission.getDoctorName() : (currentDoc != null ? currentDoc.getName() : "Dr. Incharge"),
                savedAdmission.getWard(),
                savedAdmission.getAdmissionDate()
            );
        } catch (Exception e) {
            System.err.println("Error creating billing on admit: " + e.getMessage());
        }

        // Update Bed status in beds table if a bed was assigned
        if (savedAdmission.getBed() != null && !savedAdmission.getBed().isBlank()) {
            try {
                int bNum = Integer.parseInt(savedAdmission.getBed().replaceAll("[^0-9]", ""));
                java.util.Optional<com.hms.Backend.admin.model.Bed> bedOpt = (savedAdmission.getWard() != null)
                    ? bedRepository.findByWardUnitAndBedNumber(savedAdmission.getWard(), bNum)
                    : bedRepository.findByBedNumber(bNum);
                if (bedOpt.isPresent()) {
                    com.hms.Backend.admin.model.Bed b = bedOpt.get();
                    b.setStatus("Occupied");
                    b.setPatientId(savedAdmission.getPatientId());
                    b.setPatientName(resolvedPatientName);
                    b.setDoctorId(savedAdmission.getDoctorId());
                    b.setDoctorName(savedAdmission.getDoctorName());
                    bedRepository.save(b);
                }
            } catch (Exception e) {
                System.err.println("Error setting bed to Occupied on admit: " + e.getMessage());
            }
        }

        return savedAdmission;
    }

    @Transactional
    public DoctorInpatient dischargePatient(String patientId, Long visitId) {
        Optional<DoctorInpatient> existingAdmissionOpt = repository.findFirstByPatientIdAndStatusOrderByIdDesc(patientId, "In Ward");
        
        if (existingAdmissionOpt.isPresent()) {
            DoctorInpatient existingAdmission = existingAdmissionOpt.get();
            Doctor currentDoc = resolveCurrentDoctor();
            
            // 1. Create DischargedPatient record
            DischargedPatient discharged = new DischargedPatient();
            discharged.setPatientId(existingAdmission.getPatientId());
            discharged.setPatientName(existingAdmission.getPatientName());
            discharged.setWard(existingAdmission.getWard());
            discharged.setBed(existingAdmission.getBed());
            discharged.setDiagnosis(existingAdmission.getDiagnosis());
            discharged.setAdmissionDate(existingAdmission.getAdmissionDate());
            discharged.setDischargeDate(LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss")));
            if (currentDoc != null) {
                discharged.setDoctorId(currentDoc.getDoctorId());
                discharged.setDoctorName(currentDoc.getName());
            } else {
                discharged.setDoctorId(existingAdmission.getDoctorId());
                discharged.setDoctorName(existingAdmission.getDoctorName());
            }
            
            dischargedPatientRepository.save(discharged);
            
            // Free the bed in beds table
            if (existingAdmission.getBed() != null && !existingAdmission.getBed().isBlank()) {
                try {
                    int bNum = Integer.parseInt(existingAdmission.getBed().replaceAll("[^0-9]", ""));
                    java.util.Optional<com.hms.Backend.admin.model.Bed> bedOpt = (existingAdmission.getWard() != null)
                        ? bedRepository.findByWardUnitAndBedNumber(existingAdmission.getWard(), bNum)
                        : bedRepository.findByBedNumber(bNum);
                    if (bedOpt.isPresent()) {
                        com.hms.Backend.admin.model.Bed b = bedOpt.get();
                        b.setStatus("Available");
                        b.setPatientId(null);
                        b.setPatientName(null);
                        b.setDoctorId(null);
                        b.setDoctorName(null);
                        bedRepository.save(b);
                    }
                } catch (Exception e) {
                    System.err.println("Error freeing bed on discharge: " + e.getMessage());
                }
            }

            // 2. Delete from active inpatients table
            repository.delete(existingAdmission);
            
            // 3. Log History for Discharge
            InpatientHistory history = new InpatientHistory();
            history.setPatientId(existingAdmission.getPatientId());
            history.setPatientName(existingAdmission.getPatientName());
            history.setActionType("DISCHARGED");
            history.setDescription("Discharged from " + existingAdmission.getWard());
            history.setVisitId(visitId);
            history.setAdmitDoctorId(existingAdmission.getDoctorId());
            history.setAdmitDoctorName(existingAdmission.getDoctorName());
            if (currentDoc != null) {
                history.setDischargeDoctorId(currentDoc.getDoctorId());
                history.setDischargeDoctorName(currentDoc.getName());
            } else {
                history.setDischargeDoctorId(existingAdmission.getDoctorId());
                history.setDischargeDoctorName(existingAdmission.getDoctorName());
            }
            historyRepository.save(history);
            
            try {
                inpatientBillingService.finalizeBillingOnDischarge(
                    existingAdmission.getPatientId(),
                    existingAdmission.getPatientName(),
                    existingAdmission.getDoctorName() != null ? existingAdmission.getDoctorName() : (currentDoc != null ? currentDoc.getName() : "Dr. Incharge"),
                    existingAdmission.getWard(),
                    existingAdmission.getAdmissionDate(),
                    discharged.getDischargeDate()
                );
            } catch (Exception e) {
                System.err.println("Error finalizing billing on discharge: " + e.getMessage());
            }

            return existingAdmission; // returning for controller response
        }
        throw new RuntimeException("No active admission found for patient " + patientId);
    }
}

