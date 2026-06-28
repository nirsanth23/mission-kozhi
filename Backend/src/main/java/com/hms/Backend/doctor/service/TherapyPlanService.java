package com.hms.Backend.doctor.service;

import com.hms.Backend.doctor.model.TherapyPlan;
import com.hms.Backend.doctor.repository.TherapyPlanRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class TherapyPlanService {

    private static final String DEFAULT_DOCTOR_CODE = "HMS-DOC-002";

    private final TherapyPlanRepository therapyPlanRepository;

    @Transactional(readOnly = true)
    public List<TherapyPlan> getAllTherapyPlans() {
        return therapyPlanRepository.findAllByOrderByCreatedAtDesc();
    }

    @Transactional(readOnly = true)
    public List<TherapyPlan> getPlansByDoctor(String doctorCode) {
        String code = (doctorCode == null || doctorCode.isBlank()) ? resolveCurrentDoctorCode() : doctorCode;
        return therapyPlanRepository.findByDoctorCodeOrderByCreatedAtDesc(code);
    }

    @Transactional
    public TherapyPlan createTherapyPlan(TherapyPlan plan) {
        validateTherapyPlan(plan);

        if (plan.getDoctorCode() == null || plan.getDoctorCode().isBlank()) {
            plan.setDoctorCode(resolveCurrentDoctorCode());
        }

        if (plan.getStatus() == null || plan.getStatus().isBlank()) {
            plan.setStatus("Active");
        }

        if (plan.getLastSession() == null || plan.getLastSession().isBlank()) {
            plan.setLastSession("No sessions logged yet");
        }

        plan.setCreatedAt(LocalDateTime.now());
        return therapyPlanRepository.save(plan);
    }

    private void validateTherapyPlan(TherapyPlan plan) {
        if (plan == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Therapy plan data is required");
        }
        if (plan.getPatientCode() == null || plan.getPatientCode().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Patient Code is required");
        }
        if (plan.getPatientName() == null || plan.getPatientName().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Patient Name is required");
        }
        if (plan.getDiagnosis() == null || plan.getDiagnosis().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Diagnosis / Condition Details are required");
        }
        if (plan.getTherapyType() == null || plan.getTherapyType().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Therapy Type is required");
        }
        if (plan.getFrequency() == null || plan.getFrequency() <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Valid weekly frequency is required");
        }
        if (plan.getStartDate() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Start Date is required");
        }
        if (plan.getEndDate() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "End Date is required");
        }
        if (plan.getEndDate().isBefore(plan.getStartDate())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "End Date cannot be before Start Date");
        }
    }

    private String resolveCurrentDoctorCode() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication != null && authentication.isAuthenticated() && authentication.getName() != null
                && !"anonymousUser".equalsIgnoreCase(authentication.getName())) {
            return authentication.getName().trim();
        }
        return DEFAULT_DOCTOR_CODE;
    }
}
