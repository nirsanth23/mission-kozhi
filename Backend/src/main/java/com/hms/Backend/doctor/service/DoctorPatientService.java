package com.hms.Backend.doctor.service;

import java.util.List;
import java.util.Objects;
import java.util.stream.Collectors;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.data.domain.Sort;
import static org.springframework.http.HttpStatus.NOT_FOUND;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.hms.Backend.doctor.dto.DoctorPatientDto;
import com.hms.Backend.receptionist.model.PatientRegistration;
import com.hms.Backend.receptionist.repository.PatientRegistrationRepository;

@Service
@ConditionalOnProperty(name = "doctor.api.enabled", havingValue = "true", matchIfMissing = true)
public class DoctorPatientService {

    private final PatientRegistrationRepository patientRegistrationRepository;
    private final DoctorProfileService doctorProfileService;

    public DoctorPatientService(PatientRegistrationRepository patientRegistrationRepository, DoctorProfileService doctorProfileService) {
        this.patientRegistrationRepository = patientRegistrationRepository;
        this.doctorProfileService = doctorProfileService;
    }

    @Transactional(readOnly = true)
    public List<DoctorPatientDto> getPatients(boolean filterByMyWard) {
        List<PatientRegistration> patients = patientRegistrationRepository.findAll(Sort.by(Sort.Direction.ASC, "patientId"));

        return patients.stream()
            .map(this::toDto)
            .collect(Collectors.toList());
    }

    private String getCurrentDoctorWard() {
        var profile = doctorProfileService.getCurrentDoctorProfile();
        return profile != null ? profile.getWardNumber() : "UNKNOWN";
    }

    @Transactional(readOnly = true)
    public DoctorPatientDto getPatient(Long id) {
        return toDto(findOrThrow(id));
    }

    private PatientRegistration findOrThrow(Long id) {
        Long safeId = Objects.requireNonNull(id, "Patient id must not be null");
        return patientRegistrationRepository.findAll().stream()
            .filter(patient -> Objects.equals(resolvePatientNumericId(patient), safeId))
            .findFirst()
            .orElseThrow(() -> new ResponseStatusException(NOT_FOUND, "Patient not found"));
    }

    private DoctorPatientDto toDto(PatientRegistration patient) {
        DoctorPatientDto dto = new DoctorPatientDto();
        dto.setId(resolvePatientNumericId(patient));
        dto.setPatientCode(patient.getPatientId() != null ? patient.getPatientId() : "-");
        dto.setName(patient.getName() != null ? patient.getName() : "-");
        dto.setNic(patient.getNic() != null ? patient.getNic() : "-");
        dto.setMobileNumber(patient.getMobileNumber() != null ? patient.getMobileNumber() : "-");
        dto.setDateOfBirth(null);
        dto.setAdmittedOn(null);
        dto.setWardNumber(getCurrentDoctorWard());

        dto.setAppointments(0);

        return dto;
    }

    private Long resolvePatientNumericId(PatientRegistration patient) {
        String patientCode = patient.getPatientId();
        if (patientCode != null) {
            String digits = patientCode.replaceAll("\\D", "");
            if (!digits.isEmpty()) {
                try {
                    return Long.valueOf(digits);
                } catch (NumberFormatException ignored) {
                }
            }
        }

        int hash = Math.abs(Objects.toString(patient.getNic(), "0").hashCode());
        return (long) hash;
    }
}
