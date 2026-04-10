package com.hms.Backend.receptionist.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.hms.Backend.receptionist.model.PatientAppointment;

@Repository
public interface PatientAppointmentRepository extends JpaRepository<PatientAppointment, Long> {
}
