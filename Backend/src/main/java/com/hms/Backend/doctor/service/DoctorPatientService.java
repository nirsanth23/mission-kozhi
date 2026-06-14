package com.hms.Backend.doctor.service;

import java.util.List;

import org.springframework.data.domain.Sort;
import static org.springframework.http.HttpStatus.NOT_FOUND;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.hms.Backend.receptionist.repository.PatientAppointmentRepository;
import com.hms.Backend.doctor.dto.DoctorPatientDto;
import com.hms.Backend.doctor.model.DoctorPatient;
import com.hms.Backend.doctor.repository.DoctorPatientRepository;

// Retrieves the medical history, vitals, and personal details of patients.
@Service
public class DoctorPatientService {

    private final DoctorPatientRepository doctorPatientRepository;
    private final PatientAppointmentRepository appointmentRepository;

    public DoctorPatientService(DoctorPatientRepository doctorPatientRepository, PatientAppointmentRepository appointmentRepository) {
        this.doctorPatientRepository = doctorPatientRepository;
        this.appointmentRepository = appointmentRepository;
    }

    @Transactional(readOnly = true)
    // Retrieves a complete list of patients from the system
    public List<DoctorPatientDto> getPatients() {
        return doctorPatientRepository.findAll(Sort.by(Sort.Direction.ASC, "id"))
            .stream()
            .map(this::toDto)
            .toList();
    }

    @Transactional(readOnly = true)
    // Pulls up the specific details for the requested patient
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
        
        // Count appointments from unified table using patient's patientId
        long appointmentCount = 0;
        if (patient.getPatientCode() != null) {
            appointmentCount = appointmentRepository.countByPatientPatientId(patient.getPatientCode());
        }
        dto.setAppointments((int) appointmentCount);
        
        return dto;
    }
}
