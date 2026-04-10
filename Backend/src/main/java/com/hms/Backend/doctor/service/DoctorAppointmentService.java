package com.hms.Backend.doctor.service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import static org.springframework.http.HttpStatus.BAD_REQUEST;
import static org.springframework.http.HttpStatus.NOT_FOUND;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.hms.Backend.appointments.model.Appointment;
import com.hms.Backend.appointments.repository.AppointmentRepository;
import com.hms.Backend.doctor.dto.DoctorAppointmentDto;
import com.hms.Backend.doctor.dto.DoctorProfileDto;

@Service
@ConditionalOnProperty(name = "doctor.api.enabled", havingValue = "true", matchIfMissing = true)
public class DoctorAppointmentService {

    private final AppointmentRepository appointmentRepository;
    private final DoctorProfileService doctorProfileService;

    public DoctorAppointmentService(AppointmentRepository appointmentRepository,
                                    DoctorProfileService doctorProfileService) {
        this.appointmentRepository = appointmentRepository;
        this.doctorProfileService = doctorProfileService;
    }

    @Transactional(readOnly = true)
    public List<DoctorAppointmentDto> getAppointments() {
        return getAppointmentsForDoctor(getCurrentDoctorCode());
    }

    @Transactional(readOnly = true)
    public List<DoctorAppointmentDto> getAppointmentsForDoctor(String doctorCode) {
        // Since the unified table uses doctor_id (Long), we should ideally search by doctor_id.
        // However, the current doctorCode is a string like HMS-DOC-001. 
        // We'll return all appointments for now or filter by doctor name if needed.
        // Better: Find the doctor by code first.
        
        return appointmentRepository.findAll().stream()
            .filter(app -> app.getDoctor() != null && app.getDoctor().getDoctorId() != null && app.getDoctor().getDoctorId().equalsIgnoreCase(doctorCode))
            .map(this::toDto)
            .toList();
    }

    @Transactional
    public DoctorAppointmentDto createAppointment(DoctorAppointmentDto payload) {
        throw new UnsupportedOperationException("Creation should be handled by Receptionist portal for consistency");
    }

    @Transactional
    public DoctorAppointmentDto updateAppointment(Long id, DoctorAppointmentDto payload) {
        Appointment appointment = appointmentRepository.findById(id)
            .orElseThrow(() -> new ResponseStatusException(NOT_FOUND, "Appointment not found"));
        
        appointment.setDiagnosis(payload.getDiagnosis());
        appointment.setStatus(payload.getStatus());
        appointment.setNotes(payload.getNotes());
        
        return toDto(appointmentRepository.save(appointment));
    }

    @Transactional
    public void deleteAppointment(Long id) {
        Appointment appointment = appointmentRepository.findById(id)
            .orElseThrow(() -> new ResponseStatusException(NOT_FOUND, "Appointment not found"));
        appointmentRepository.delete(appointment);
    }

    private DoctorAppointmentDto toDto(Appointment appointment) {
        DoctorAppointmentDto dto = new DoctorAppointmentDto();
        dto.setId(appointment.getId());
        dto.setPatientId(null); // Not used in this context
        dto.setPatientCode(appointment.getPatient() != null ? appointment.getPatient().getPatientId() : "N/A");
        dto.setPatientName(appointment.getPatient() != null ? appointment.getPatient().getName() : "N/A");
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

    private String getCurrentDoctorCode() {
        DoctorProfileDto doctorProfile = doctorProfileService.getCurrentDoctorProfile();
        return doctorProfile != null && doctorProfile.getDoctorCode() != null ? doctorProfile.getDoctorCode() : "UNKNOWN";
    }
}