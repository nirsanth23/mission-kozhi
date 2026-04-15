package com.hms.Backend.appointments.repository;

import com.hms.Backend.appointments.model.Appointment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AppointmentRepository extends JpaRepository<Appointment, Long> {
    List<Appointment> findByDoctorDoctorIdOrderByAppointmentDateAscAppointmentTimeAsc(String doctorId);
    List<Appointment> findByDoctorId(Long doctorId);
    List<Appointment> findByPatientNic(String nic);
    long countByPatientNic(String nic);
    long countByDoctorIdAndAppointmentDateAndAppointmentTime(Long doctorId, String appointmentDate, String appointmentTime);
    long countByDoctorNameAndAppointmentDate(String doctorName, String appointmentDate);
}
