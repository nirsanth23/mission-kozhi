package com.hms.Backend.doctor.service;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import static org.springframework.http.HttpStatus.NOT_FOUND;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.hms.Backend.receptionist.model.PatientAppointment;
import com.hms.Backend.receptionist.repository.PatientAppointmentRepository;
import com.hms.Backend.doctor.dto.DoctorAppointmentDto;
import com.hms.Backend.doctor.dto.DoctorProfileDto;
import com.hms.Backend.receptionist.repository.PatientRegistrationRepository;

@Service
@ConditionalOnProperty(name = "doctor.api.enabled", havingValue = "true", matchIfMissing = true)
public class DoctorAppointmentService {

    private final PatientAppointmentRepository appointmentRepository;
    private final DoctorProfileService doctorProfileService;
    private final PatientRegistrationRepository patientRegistrationRepository;

    public DoctorAppointmentService(PatientAppointmentRepository appointmentRepository,
                                    DoctorProfileService doctorProfileService,
                                    PatientRegistrationRepository patientRegistrationRepository) {
        this.appointmentRepository = appointmentRepository;
        this.doctorProfileService = doctorProfileService;
        this.patientRegistrationRepository = patientRegistrationRepository;
    }

    @Transactional(readOnly = true)
    public List<DoctorAppointmentDto> getAppointments() {
        return getAppointmentsForDoctor(getCurrentDoctorCode());
    }

    @Transactional(readOnly = true)
    public List<DoctorAppointmentDto> getAppointmentsForDoctor(String doctorCode) {
        DoctorProfileDto profile = doctorProfileService.getCurrentDoctorProfile();
        String doctorName = profile != null ? profile.getFullName() : "";
        return appointmentRepository.findByDoctorNameOrderByAppointmentDateAscAppointmentTimeAsc(doctorName).stream()
            .map(this::toDto)
            .toList();
    }

    @Transactional
    public DoctorAppointmentDto createAppointment(DoctorAppointmentDto payload) {
        throw new UnsupportedOperationException("Creation should be handled by Receptionist portal for consistency");
    }

    @Transactional
    public DoctorAppointmentDto updateAppointment(String id, DoctorAppointmentDto payload) {
        PatientAppointment appointment = appointmentRepository.findById(id)
            .orElseThrow(() -> new ResponseStatusException(NOT_FOUND, "Appointment not found"));
        
        if (payload.getDiagnosis() != null) {
            appointment.setNotes(payload.getDiagnosis());
        }
        if (payload.getStatus() != null) {
            appointment.setStatus(payload.getStatus());
        }
        if (payload.getNotes() != null) {
            appointment.setNotes(payload.getNotes());
        }
        
        return toDto(appointmentRepository.save(appointment));
    }

    @Transactional
    public void deleteAppointment(String id) {
        PatientAppointment appointment = appointmentRepository.findById(id)
            .orElseThrow(() -> new ResponseStatusException(NOT_FOUND, "Appointment not found"));
        appointmentRepository.delete(appointment);
    }

    private DoctorAppointmentDto toDto(PatientAppointment appointment) {
        DoctorAppointmentDto dto = new DoctorAppointmentDto();
        dto.setId(appointment.getAppointmentId());
        String patientCode = appointment.getPatientId();
        dto.setPatientId(null);
        dto.setPatientCode(patientCode != null ? patientCode : "N/A");
        dto.setPatientName(appointment.getPatientName() != null ? appointment.getPatientName() : "N/A");
        dto.setPatientMobileNumber(resolvePatientMobileNumber(patientCode, appointment));
        dto.setDoctorCode(null);
        dto.setDoctorName(appointment.getDoctorName() != null ? appointment.getDoctorName() : "N/A");
        
        try {
            if (appointment.getAppointmentDate() != null && appointment.getAppointmentTime() != null) {
                String fullDateTime = appointment.getAppointmentDate() + "T" + appointment.getAppointmentTime();
                dto.setAppointmentDateTime(LocalDateTime.parse(fullDateTime));
            }
        } catch (Exception e) {
            // Fallback
        }
        
        dto.setStatus(appointment.getStatus());
        dto.setNotes(appointment.getNotes());
        dto.setDiagnosis(appointment.getNotes());
        return dto;
    }

    private String resolvePatientMobileNumber(String patientCode, PatientAppointment appointment) {
        if (patientCode == null || patientCode.trim().isEmpty()) {
            return "N/A";
        }

        return patientRegistrationRepository.findByPatientId(patientCode)
            .map(patient -> patient.getMobileNumber() != null && !patient.getMobileNumber().trim().isEmpty()
                ? patient.getMobileNumber()
                : "N/A")
            .orElse("N/A");
    }

    private String getCurrentDoctorCode() {
        DoctorProfileDto doctorProfile = doctorProfileService.getCurrentDoctorProfile();
        return doctorProfile != null && doctorProfile.getDoctorCode() != null ? doctorProfile.getDoctorCode() : "UNKNOWN";
    }
}
