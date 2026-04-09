package com.hms.Backend.doctor.repository;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.hms.Backend.doctor.model.DoctorAppointment;

public interface DoctorAppointmentRepository extends JpaRepository<DoctorAppointment, Long> {
	long countByPatientId(Long patientId);
	List<DoctorAppointment> findByDoctorCodeAndAppointmentDateTimeBetweenOrderByAppointmentDateTimeAsc(String doctorCode, LocalDateTime startInclusive, LocalDateTime endExclusive);
	long countByDoctorCodeAndAppointmentDateTimeBetween(String doctorCode, LocalDateTime startInclusive, LocalDateTime endExclusive);
}