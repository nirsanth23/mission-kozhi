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

import com.hms.Backend.doctor.dto.DoctorAppointmentDto;
import com.hms.Backend.doctor.dto.DoctorProfileDto;
import com.hms.Backend.doctor.model.DoctorAppointment;
import com.hms.Backend.doctor.model.DoctorPatient;
import com.hms.Backend.doctor.repository.DoctorAppointmentRepository;
import com.hms.Backend.doctor.repository.DoctorPatientRepository;

@Service
@ConditionalOnProperty(name = "doctor.api.enabled", havingValue = "true", matchIfMissing = true)
public class DoctorAppointmentService {

    private final DoctorAppointmentRepository doctorAppointmentRepository;
    private final DoctorPatientRepository doctorPatientRepository;
    private final DoctorProfileService doctorProfileService;

    public DoctorAppointmentService(DoctorAppointmentRepository doctorAppointmentRepository,
                                    DoctorPatientRepository doctorPatientRepository,
                                    DoctorProfileService doctorProfileService) {
        this.doctorAppointmentRepository = doctorAppointmentRepository;
        this.doctorPatientRepository = doctorPatientRepository;
        this.doctorProfileService = doctorProfileService;
    }

    @Transactional(readOnly = true)
    public List<DoctorAppointmentDto> getAppointments() {
        return getAppointmentsForDoctor(getCurrentDoctorCode());
    }

    @Transactional(readOnly = true)
    public List<DoctorAppointmentDto> getAppointmentsForDoctor(String doctorCode) {
        String normalizedDoctorCode = normalizeDoctorCode(doctorCode);
        LocalDate today = LocalDate.now();
        LocalDateTime startOfDay = today.atStartOfDay();
        LocalDateTime endOfDay = today.plusDays(1).atStartOfDay();

        return doctorAppointmentRepository.findByDoctorCodeAndAppointmentDateTimeBetweenOrderByAppointmentDateTimeAsc(
                normalizedDoctorCode, startOfDay, endOfDay)
            .stream()
            .map(this::toDto)
            .toList();
    }

    @Transactional(readOnly = true)
    public long getTodayAppointmentCountForDoctor(String doctorCode) {
        String normalizedDoctorCode = normalizeDoctorCode(doctorCode);
        LocalDate today = LocalDate.now();
        return doctorAppointmentRepository.countByDoctorCodeAndAppointmentDateTimeBetween(
                normalizedDoctorCode, today.atStartOfDay(), today.plusDays(1).atStartOfDay());
    }

    @Transactional
    public DoctorAppointmentDto createAppointment(DoctorAppointmentDto payload) {
        validatePayload(payload);
        DoctorAppointment appointment = new DoctorAppointment();

        DoctorPatient patient = resolveOrCreatePatient(payload);
        applyPayload(appointment, payload, patient);
        return toDto(doctorAppointmentRepository.save(appointment));
    }

    @Transactional
    public DoctorAppointmentDto updateAppointment(Long id, DoctorAppointmentDto payload) {
        validatePayload(payload);
        DoctorAppointment appointment = doctorAppointmentRepository.findById(id)
            .orElseThrow(() -> new ResponseStatusException(NOT_FOUND, "Appointment not found"));
        DoctorPatient patient = resolveOrCreatePatient(payload);
        applyPayload(appointment, payload, patient);
        return toDto(doctorAppointmentRepository.save(appointment));
    }

    @Transactional
    public void deleteAppointment(Long id) {
        DoctorAppointment appointment = doctorAppointmentRepository.findById(id)
            .orElseThrow(() -> new ResponseStatusException(NOT_FOUND, "Appointment not found"));
        doctorAppointmentRepository.delete(appointment);
    }

    private void validatePayload(DoctorAppointmentDto payload) {
        if (payload == null || payload.getAppointmentDateTime() == null || payload.getPatientName() == null || payload.getPatientName().isBlank()) {
            throw new ResponseStatusException(BAD_REQUEST, "Appointment date and patient name are required");
        }
    }

    private void applyPayload(DoctorAppointment appointment, DoctorAppointmentDto payload, DoctorPatient patient) {
        appointment.setPatientId(patient.getId());
        appointment.setPatientCode(patient.getPatientCode());
        appointment.setDoctorCode(normalizeDoctorCode(payload.getDoctorCode()));
        appointment.setDoctorName(normalizeDoctorName(payload.getDoctorName()));
        appointment.setPatientName(payload.getPatientName().trim());
        appointment.setAppointmentDateTime(payload.getAppointmentDateTime());
        appointment.setStatus(normalizeStatus(payload.getStatus()));
        appointment.setNotes(payload.getNotes());
    }

    private DoctorAppointmentDto toDto(DoctorAppointment appointment) {
        DoctorAppointmentDto dto = new DoctorAppointmentDto();
        dto.setId(appointment.getId());
        dto.setPatientId(appointment.getPatientId());
        dto.setPatientCode(appointment.getPatientCode());
        dto.setPatientName(appointment.getPatientName());
        dto.setDoctorCode(appointment.getDoctorCode());
        dto.setDoctorName(appointment.getDoctorName());
        dto.setAppointmentDateTime(appointment.getAppointmentDateTime());
        dto.setStatus(appointment.getStatus());
        dto.setNotes(appointment.getNotes());
        return dto;
    }

    private DoctorPatient resolveOrCreatePatient(DoctorAppointmentDto payload) {
        if (payload.getPatientId() != null) {
            return doctorPatientRepository.findById(payload.getPatientId())
                .orElseThrow(() -> new ResponseStatusException(NOT_FOUND, "Patient not found"));
        }

        if (payload.getPatientCode() != null && !payload.getPatientCode().isBlank()) {
            return doctorPatientRepository.findByPatientCodeIgnoreCase(payload.getPatientCode().trim())
                .orElseGet(() -> createPatient(payload));
        }

        return createPatient(payload);
    }

    private DoctorPatient createPatient(DoctorAppointmentDto payload) {
        DoctorPatient patient = new DoctorPatient();
        patient.setPatientCode(payload.getPatientCode() != null && !payload.getPatientCode().isBlank()
            ? payload.getPatientCode().trim()
            : generateNextPatientCode());
        patient.setName(payload.getPatientName().trim());
        patient.setNic(payload.getPatientNic());
        patient.setMobileNumber(payload.getPatientMobileNumber());
        patient.setDateOfBirth(payload.getPatientDateOfBirth());
        patient.setAdmittedOn(payload.getPatientAdmittedOn());
        return doctorPatientRepository.save(patient);
    }

    private String generateNextPatientCode() {
        long nextNumber = doctorPatientRepository.count() + 1;
        return String.format("P%03d", nextNumber);
    }

    private String normalizeDoctorCode(String doctorCode) {
        if (doctorCode != null && !doctorCode.isBlank()) {
            return doctorCode.trim();
        }

        DoctorProfileDto doctorProfile = doctorProfileService.getCurrentDoctorProfile();
        return doctorProfile != null && doctorProfile.getDoctorCode() != null ? doctorProfile.getDoctorCode().trim() : "UNKNOWN";
    }

    private String normalizeDoctorName(String doctorName) {
        if (doctorName != null && !doctorName.isBlank()) {
            return doctorName.trim();
        }

        DoctorProfileDto doctorProfile = doctorProfileService.getCurrentDoctorProfile();
        return doctorProfile != null && doctorProfile.getFullName() != null ? doctorProfile.getFullName().trim() : "Unknown Doctor";
    }

    private String getCurrentDoctorCode() {
        DoctorProfileDto doctorProfile = doctorProfileService.getCurrentDoctorProfile();
        return doctorProfile != null && doctorProfile.getDoctorCode() != null ? doctorProfile.getDoctorCode() : "UNKNOWN";
    }

    private String normalizeStatus(String status) {
        return status == null || status.isBlank() ? "Scheduled" : status.trim();
    }
}