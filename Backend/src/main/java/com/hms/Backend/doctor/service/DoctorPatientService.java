package com.hms.Backend.doctor.service;

import java.util.List;
import java.util.stream.Collectors;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import static org.springframework.http.HttpStatus.NOT_FOUND;

import com.hms.Backend.appointments.repository.AppointmentRepository;
import com.hms.Backend.doctor.dto.DoctorPatientDto;
import com.hms.Backend.receptionist.model.Inpatient;
import com.hms.Backend.receptionist.repository.InpatientRepository;

@Service
@ConditionalOnProperty(name = "doctor.api.enabled", havingValue = "true", matchIfMissing = true)
public class DoctorPatientService {

    private final InpatientRepository inpatientRepository;
    private final AppointmentRepository appointmentRepository;
    private final DoctorProfileService doctorProfileService;

    public DoctorPatientService(InpatientRepository inpatientRepository, 
                                AppointmentRepository appointmentRepository,
                                DoctorProfileService doctorProfileService) {
        this.inpatientRepository = inpatientRepository;
        this.appointmentRepository = appointmentRepository;
        this.doctorProfileService = doctorProfileService;
    }

    @Transactional(readOnly = true)
    public List<DoctorPatientDto> getPatients(boolean filterByMyWard) {
        List<Inpatient> inpatients;
        if (filterByMyWard) {
            String myWard = getCurrentDoctorWard();
            inpatients = inpatientRepository.findByWard(myWard);
        } else {
            inpatients = inpatientRepository.findAll(Sort.by(Sort.Direction.ASC, "id"));
        }
        
        return inpatients.stream()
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

    private Inpatient findOrThrow(Long id) {
        return inpatientRepository.findById(id)
            .orElseThrow(() -> new ResponseStatusException(NOT_FOUND, "Patient not found"));
    }

    private DoctorPatientDto toDto(Inpatient patient) {
        DoctorPatientDto dto = new DoctorPatientDto();
        dto.setId(patient.getId());
        dto.setPatientCode(patient.getPatientId()); // In Inpatient it's called patientId
        dto.setName(patient.getPatientName());    // In Inpatient it's called patientName
        
        // Inpatient doesn't have NIC or phone directly in the model we saw, 
        // but let's map what we have
        dto.setNic(""); 
        dto.setMobileNumber(""); 
        
        // Mapping formatted strings to LocalDate if possible, or just leaving as null
        // Receptionist portal uses Strings for dates
        dto.setDateOfBirth(null); 
        dto.setAdmittedOn(null); 
        
        dto.setWardNumber(patient.getWard());
        
        // Count appointments if we can link by name or ID (Inpatient has patientName)
        // Since Inpatient doesn't have NIC, we might need to look up PatientRegistration
        // For now, let's keep it 0 or try to find a link
        dto.setAppointments(0);
        
        return dto;
    }
}