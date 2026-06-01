package com.hms.Backend.nurse.service;

import com.hms.Backend.nurse.model.NurseInpatientVisit;
import com.hms.Backend.nurse.repository.NurseInpatientVisitRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class NurseInpatientVisitService {

    @Autowired
    private NurseInpatientVisitRepository visitRepository;

    @Autowired
    private NurseInpatientBillingService billingService;

    public List<NurseInpatientVisit> getVisitsByPatientId(String patientId) {
        return visitRepository.findByPatientIdOrderByVisitDateTimeDesc(patientId);
    }

    public List<NurseInpatientVisit> getVisitsByNurseId(String nurseId) {
        return visitRepository.findByNurseIdOrderByVisitDateTimeDesc(nurseId);
    }

    public NurseInpatientVisit saveVisit(NurseInpatientVisit visit) {
        NurseInpatientVisit saved = visitRepository.save(visit);

        // Recalculate billing for the patient
        if (saved.getPatientId() != null) {
            billingService.recalculateInpatientBilling(saved.getPatientId());
        }

        return saved;
    }

    public void deleteVisit(Long id) {
        visitRepository.findById(id).ifPresent(visit -> {
            String patientId = visit.getPatientId();
            visitRepository.deleteById(id);
            billingService.recalculateInpatientBilling(patientId);
        });
    }

    public long getVisitCount(String patientId) {
        return visitRepository.countByPatientId(patientId);
    }
}