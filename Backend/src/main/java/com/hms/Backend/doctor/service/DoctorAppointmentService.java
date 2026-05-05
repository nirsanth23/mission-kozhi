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

// Manages the doctor's daily appointment schedule and handles status updates.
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
    // Retrieves a complete list of appointments from the system
    public List<DoctorAppointmentDto> getAppointments() {
        return getAppointmentsForDoctor(getCurrentDoctorCode());
    }

    @Transactional(readOnly = true)
    // Pulls up the specific details for the requested appointments for doctor
    public List<DoctorAppointmentDto> getAppointmentsForDoctor(String doctorCode) {
        return appointmentRepository.findByDoctorDoctorIdOrderByAppointmentDateAscAppointmentTimeAsc(doctorCode).stream()
            .map(this::toDto)
            .toList();
    }

    @Transactional
    // Sets up and registers a brand new appointment into the database
    public DoctorAppointmentDto createAppointment(DoctorAppointmentDto payload) {
        throw new UnsupportedOperationException("Creation should be handled by Receptionist portal for consistency");
    }

    @Transactional
    // Securely saves any updates or changes made to the appointment
    public DoctorAppointmentDto updateAppointment(Long id, DoctorAppointmentDto payload) {
        PatientAppointment appointment = appointmentRepository.findById(id)
            .orElseThrow(() -> new ResponseStatusException(NOT_FOUND, "Appointment not found"));
        
        if (payload.getDiagnosis() != null) {
            appointment.setDiagnosis(payload.getDiagnosis());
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
    // Safely removes the appointment to keep the system clean
    public void deleteAppointment(Long id) {
        PatientAppointment appointment = appointmentRepository.findById(id)
            .orElseThrow(() -> new ResponseStatusException(NOT_FOUND, "Appointment not found"));
        appointmentRepository.delete(appointment);
    }

    private DoctorAppointmentDto toDto(PatientAppointment appointment) {
        DoctorAppointmentDto dto = new DoctorAppointmentDto();
        dto.setId(appointment.getId());
        String patientCode = appointment.getPatient() != null ? appointment.getPatient().getPatientId() : null;
        dto.setPatientId(null); // Not used in this context
        dto.setPatientCode(patientCode != null ? patientCode : "N/A");
        dto.setPatientName(appointment.getPatient() != null ? appointment.getPatient().getName() : "N/A");
        dto.setPatientMobileNumber(resolvePatientMobileNumber(patientCode, appointment));
        dto.setDoctorCode(appointment.getDoctor() != null ? appointment.getDoctor().getDoctorId() : "N/A");
        dto.setDoctorName(appointment.getDoctor() != null ? appointment.getDoctor().getName() : "N/A");
        
        // Convert string date/time to LocalDateTime if needed by DTO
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
        dto.setDiagnosis(appointment.getDiagnosis());
        return dto;
    }

    private String resolvePatientMobileNumber(String patientCode, PatientAppointment appointment) {
        if (appointment != null && appointment.getPatient() != null && appointment.getPatient().getMobileNumber() != null && !appointment.getPatient().getMobileNumber().trim().isEmpty()) {
            return appointment.getPatient().getMobileNumber();
        }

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
