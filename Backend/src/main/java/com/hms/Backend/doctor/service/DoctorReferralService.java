package com.hms.Backend.doctor.service;

import static org.springframework.http.HttpStatus.BAD_REQUEST;
import static org.springframework.http.HttpStatus.FORBIDDEN;
import static org.springframework.http.HttpStatus.NOT_FOUND;

import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.List;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.hms.Backend.admin.model.Doctor;
import com.hms.Backend.admin.repository.DoctorRepository;
import com.hms.Backend.doctor.dto.DoctorReferralCreateRequestDto;
import com.hms.Backend.doctor.dto.DoctorReferralDoctorOptionDto;
import com.hms.Backend.doctor.dto.DoctorReferralDto;
import com.hms.Backend.doctor.model.DoctorReferral;
import com.hms.Backend.doctor.model.PatientVisit;
import com.hms.Backend.doctor.repository.DoctorReferralRepository;
import com.hms.Backend.receptionist.model.PatientRegistration;
import com.hms.Backend.receptionist.repository.PatientRegistrationRepository;

import lombok.RequiredArgsConstructor;

// Manages the process of referring a patient to another specialist or doctor.
@Service
@RequiredArgsConstructor
public class DoctorReferralService {

    private static final String DEFAULT_DOCTOR_CODE = "HMS-DOC-001";

    private final DoctorReferralRepository doctorReferralRepository;
    private final DoctorRepository doctorRepository;
    private final PatientRegistrationRepository patientRegistrationRepository;
    private final PatientVisitService patientVisitService;

    @Transactional
    // Sets up and registers a brand new referral into the database
    public DoctorReferralDto createReferral(DoctorReferralCreateRequestDto payload) {
        if (payload == null) {
            throw new ResponseStatusException(BAD_REQUEST, "Referral payload is required");
        }

        String patientCode = normalize(payload.getPatientCode());
        String toDoctorCode = normalize(payload.getToDoctorCode());

        if (patientCode == null || toDoctorCode == null) {
            throw new ResponseStatusException(BAD_REQUEST, "patientCode and toDoctorCode are required");
        }

        PatientRegistration patient = patientRegistrationRepository.findByPatientId(patientCode)
            .orElseThrow(() -> new ResponseStatusException(BAD_REQUEST, "Patient does not exist in patient registration records"));

        String patientName = normalize(patient.getName());
        if (patientName == null) {
            throw new ResponseStatusException(BAD_REQUEST, "Patient exists but has no valid name in records");
        }

        Doctor currentDoctor = resolveCurrentDoctor();
        if (currentDoctor == null) {
            throw new ResponseStatusException(NOT_FOUND, "Current doctor profile was not found");
        }

        Doctor targetDoctor = doctorRepository.findByDoctorId(toDoctorCode)
            .orElseThrow(() -> new ResponseStatusException(NOT_FOUND, "Target doctor not found"));

        if (toDoctorCode.equalsIgnoreCase(currentDoctor.getDoctorId())) {
            throw new ResponseStatusException(BAD_REQUEST, "You cannot refer a patient to yourself");
        }

        DoctorReferral referral = new DoctorReferral();
        referral.setPatientCode(patientCode);
        referral.setPatientName(patientName);
        referral.setReferredByDoctorCode(currentDoctor.getDoctorId());
        referral.setReferredByDoctorName(currentDoctor.getName());
        referral.setReferredToDoctorCode(targetDoctor.getDoctorId());
        referral.setReferredToDoctorName(targetDoctor.getName());
        referral.setVisitId(resolveVisitId(payload.getVisitId(), patientCode, currentDoctor.getDoctorId()));
        referral.setNotes(normalize(payload.getNotes()));
        referral.setStatus("PENDING");
        referral.setSeenByReceiver(Boolean.FALSE);

        return toDto(doctorReferralRepository.save(referral));
    }

    @Transactional(readOnly = true)
    // Retrieves a complete list of incoming referrals from the system
    public List<DoctorReferralDto> getIncomingReferrals() {
        Doctor currentDoctor = resolveCurrentDoctor();
        if (currentDoctor == null) {
            return List.of();
        }

        return doctorReferralRepository.findByReferredToDoctorCodeOrderByCreatedAtDesc(currentDoctor.getDoctorId())
            .stream()
            .map(this::toDto)
            .toList();
    }

    @Transactional(readOnly = true)
    // Retrieves a complete list of sent referrals from the system
    public List<DoctorReferralDto> getSentReferrals() {
        Doctor currentDoctor = resolveCurrentDoctor();
        if (currentDoctor == null) {
            return List.of();
        }

        return doctorReferralRepository.findByReferredByDoctorCodeOrderByCreatedAtDesc(currentDoctor.getDoctorId())
            .stream()
            .map(this::toDto)
            .toList();
    }

    @Transactional
    // Handles the business logic to mark the referral seen
    public DoctorReferralDto markReferralSeen(Long referralId) {
        if (referralId == null) {
            throw new ResponseStatusException(BAD_REQUEST, "Referral id is required");
        }

        Doctor currentDoctor = resolveCurrentDoctor();
        if (currentDoctor == null) {
            throw new ResponseStatusException(NOT_FOUND, "Current doctor profile was not found");
        }

        DoctorReferral referral = doctorReferralRepository.findById(referralId)
            .orElseThrow(() -> new ResponseStatusException(NOT_FOUND, "Referral not found"));

        if (!currentDoctor.getDoctorId().equalsIgnoreCase(referral.getReferredToDoctorCode())) {
            throw new ResponseStatusException(FORBIDDEN, "You are not allowed to update this referral");
        }

        referral.setSeenByReceiver(Boolean.TRUE);
        referral.setSeenAt(LocalDateTime.now());
        referral.setStatus("SEEN");

        return toDto(doctorReferralRepository.save(referral));
    }

    @Transactional(readOnly = true)
    // Retrieves a complete list of referable doctors from the system
    public List<DoctorReferralDoctorOptionDto> getReferableDoctors(String query) {
        String normalizedQuery = normalize(query);
        Doctor currentDoctor = resolveCurrentDoctor();
        String currentDoctorCode = currentDoctor != null ? currentDoctor.getDoctorId() : null;

        return doctorRepository.findAll().stream()
            .filter(doctor -> doctor.getDoctorId() != null)
            .filter(doctor -> currentDoctorCode == null || !doctor.getDoctorId().equalsIgnoreCase(currentDoctorCode))
            .filter(doctor -> {
                if (normalizedQuery == null) {
                    return true;
                }
                String name = doctor.getName() != null ? doctor.getName().toLowerCase() : "";
                String code = doctor.getDoctorId() != null ? doctor.getDoctorId().toLowerCase() : "";
                String specialization = doctor.getSpecialization() != null ? doctor.getSpecialization().toLowerCase() : "";
                String q = normalizedQuery.toLowerCase();
                return name.contains(q) || code.contains(q) || specialization.contains(q);
            })
            .sorted(Comparator.comparing(Doctor::getName, Comparator.nullsLast(String.CASE_INSENSITIVE_ORDER)))
            .map(this::toDoctorOption)
            .toList();
    }

    private DoctorReferralDto toDto(DoctorReferral referral) {
        DoctorReferralDto dto = new DoctorReferralDto();
        dto.setId(referral.getId());
        dto.setPatientCode(referral.getPatientCode());
        dto.setPatientName(referral.getPatientName());
        dto.setReferredByDoctorCode(referral.getReferredByDoctorCode());
        dto.setReferredByDoctorName(referral.getReferredByDoctorName());
        dto.setReferredToDoctorCode(referral.getReferredToDoctorCode());
        dto.setReferredToDoctorName(referral.getReferredToDoctorName());
        dto.setVisitId(referral.getVisitId());
        dto.setNotes(referral.getNotes());
        dto.setStatus(referral.getStatus());
        dto.setSeenByReceiver(referral.getSeenByReceiver());
        dto.setSeenAt(referral.getSeenAt());
        dto.setCreatedAt(referral.getCreatedAt());
        return dto;
    }

    private Long resolveVisitId(Long visitId, String patientCode, String doctorCode) {
        if (visitId != null) {
            PatientVisit visit = patientVisitService.getVisitOrThrow(visitId);
            if (!patientCode.equalsIgnoreCase(visit.getPatientCode()) || !doctorCode.equalsIgnoreCase(visit.getDoctorCode())) {
                throw new ResponseStatusException(BAD_REQUEST, "visitId does not match doctor/patient for this referral");
            }
            return visit.getVisitId();
        }

        PatientVisit visit = patientVisitService.createVisit(patientCode, doctorCode, "referral", null);
        return visit.getVisitId();
    }

    private DoctorReferralDoctorOptionDto toDoctorOption(Doctor doctor) {
        DoctorReferralDoctorOptionDto dto = new DoctorReferralDoctorOptionDto();
        dto.setDoctorCode(doctor.getDoctorId());
        dto.setDoctorName(doctor.getName());
        dto.setSpecialization(doctor.getSpecialization());
        dto.setStatus(doctor.getStatus());
        return dto;
    }

    private String normalize(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private Doctor resolveCurrentDoctor() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();

        if (authentication != null && authentication.isAuthenticated() && authentication.getName() != null
            && !"anonymousUser".equalsIgnoreCase(authentication.getName())) {
            String username = authentication.getName().trim();

            return doctorRepository.findByDoctorId(username)
                .or(() -> doctorRepository.findByEmailIgnoreCase(username))
                .or(() -> doctorRepository.findByDoctorId(DEFAULT_DOCTOR_CODE))
                .or(() -> doctorRepository.findTopByOrderByIdAsc())
                .orElse(null);
        }

        return doctorRepository.findByDoctorId(DEFAULT_DOCTOR_CODE)
            .or(() -> doctorRepository.findTopByOrderByIdAsc())
            .orElse(null);
    }
}
