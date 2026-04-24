package com.hms.Backend.doctor.service;

import com.hms.Backend.doctor.model.PatientVisit;
import com.hms.Backend.doctor.repository.PatientVisitRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class PatientVisitService {

    private final PatientVisitRepository patientVisitRepository;

    @Transactional
    public PatientVisit createVisit(String patientCode, String doctorCode, String visitType, String notes) {
        PatientVisit visit = new PatientVisit(patientCode, doctorCode, visitType, notes);
        return patientVisitRepository.save(visit);
    }

    @Transactional(readOnly = true)
    public List<PatientVisit> getPatientVisits(String patientCode) {
        return patientVisitRepository.findByPatientCodeOrderByVisitDateDesc(patientCode);
    }

    @Transactional(readOnly = true)
    public List<PatientVisit> getDoctorVisits(String doctorCode) {
        return patientVisitRepository.findByDoctorCodeOrderByVisitDateDesc(doctorCode);
    }

    @Transactional(readOnly = true)
    public List<PatientVisit> getPatientDoctorVisits(String patientCode, String doctorCode) {
        return patientVisitRepository.findByPatientCodeAndDoctorCodeOrderByVisitDateDesc(patientCode, doctorCode);
    }
}
