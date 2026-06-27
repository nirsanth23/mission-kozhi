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

        // Populate raw date and time strings
        dto.setAppointmentDate(appointment.getAppointmentDate());
        dto.setAppointmentTime(appointment.getAppointmentTime());
        dto.setDepartment(appointment.getDepartment());
        dto.setConsultationType(appointment.getConsultationType());
        dto.setPriority(appointment.getPriority());

        // Try to build a combined LocalDateTime
        try {
            if (appointment.getAppointmentDate() != null && appointment.getAppointmentTime() != null) {
                String timeStr = appointment.getAppointmentTime().trim();
                String time24;

                // Handle "HH:MM AM/PM" or "HH.MM" formats
                if (timeStr.toUpperCase().contains("AM") || timeStr.toUpperCase().contains("PM")) {
                    // Parse 12-hour format like "10:10 AM" or "08.00 PM"
                    String cleaned = timeStr.replace(".", ":").trim();
                    String[] parts = cleaned.split("\\s+");
                    String timePart = parts[0];
                    String amPm = parts.length > 1 ? parts[1].toUpperCase() : "AM";
                    String[] hm = timePart.split(":");
                    int hour = Integer.parseInt(hm[0]);
                    int minute = hm.length > 1 ? Integer.parseInt(hm[1]) : 0;
                    if ("PM".equals(amPm) && hour != 12) hour += 12;
                    if ("AM".equals(amPm) && hour == 12) hour = 0;
                    time24 = String.format("%02d:%02d", hour, minute);
                } else if (timeStr.contains(".")) {
                    // Handle "08.00" format
                    time24 = timeStr.replace(".", ":");
                } else {
                    time24 = timeStr;
                }

                String fullDateTime = appointment.getAppointmentDate() + "T" + time24;
                dto.setAppointmentDateTime(LocalDateTime.parse(fullDateTime));
            }
        } catch (Exception e) {
            // Fallback: appointmentDateTime stays null, raw date/time strings are still available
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
