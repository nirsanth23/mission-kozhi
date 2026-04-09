package com.hms.Backend.doctor.service;

import java.util.List;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.data.domain.Sort;
import static org.springframework.http.HttpStatus.NOT_FOUND;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.hms.Backend.doctor.dto.DoctorPatientDto;
import com.hms.Backend.doctor.model.DoctorPatient;
import com.hms.Backend.doctor.repository.DoctorAppointmentRepository;
import com.hms.Backend.doctor.repository.DoctorPatientRepository;

@Service
@ConditionalOnProperty(name = "doctor.api.enabled", havingValue = "true", matchIfMissing = true)
public class DoctorPatientService {

    private final DoctorPatientRepository doctorPatientRepository;
    private final DoctorAppointmentRepository doctorAppointmentRepository;

    public DoctorPatientService(DoctorPatientRepository doctorPatientRepository, DoctorAppointmentRepository doctorAppointmentRepository) {
        this.doctorPatientRepository = doctorPatientRepository;
        this.doctorAppointmentRepository = doctorAppointmentRepository;
    }

    @Transactional(readOnly = true)
    public List<DoctorPatientDto> getPatients() {
        return doctorPatientRepository.findAll(Sort.by(Sort.Direction.ASC, "id"))
            .stream()
            .map(this::toDto)
            .toList();
    }

    @Transactional(readOnly = true)
    public DoctorPatientDto getPatient(Long id) {
        return toDto(findOrThrow(id));
    }

    private DoctorPatient findOrThrow(Long id) {
        return doctorPatientRepository.findById(id)
            .orElseThrow(() -> new ResponseStatusException(NOT_FOUND, "Patient not found"));
    }

    private DoctorPatientDto toDto(DoctorPatient patient) {
        DoctorPatientDto dto = new DoctorPatientDto();
        dto.setId(patient.getId());
        dto.setPatientCode(patient.getPatientCode());
        dto.setName(patient.getName());
        dto.setNic(patient.getNic());
        dto.setMobileNumber(patient.getMobileNumber());
        dto.setDateOfBirth(patient.getDateOfBirth());
        dto.setAdmittedOn(patient.getAdmittedOn());
        dto.setAppointments((int) doctorAppointmentRepository.countByPatientId(patient.getId()));
        return dto;
    }
}