package com.hms.Backend.receptionist.repository;

import com.hms.Backend.receptionist.model.PatientAppointment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface PatientAppointmentRepository extends JpaRepository<PatientAppointment, String> {
    
    @org.springframework.data.jpa.repository.Query(value = "SELECT * FROM appointments WHERE appointment_id ~ '^API[0-9]+$' ORDER BY CAST(SUBSTRING(appointment_id, 4) AS INTEGER) DESC LIMIT 1", nativeQuery = true)
    java.util.Optional<PatientAppointment> findLastAppointmentByNumericId();

    List<PatientAppointment> findByDoctorNameOrderByAppointmentDateAscAppointmentTimeAsc(String doctorName);
    List<PatientAppointment> findByDoctorName(String doctorName);
    List<PatientAppointment> findByDoctorNameAndAppointmentDate(String doctorName, String appointmentDate);
    List<PatientAppointment> findByDoctorNameInAndAppointmentDate(java.util.Collection<String> doctorNames, String appointmentDate);
    List<PatientAppointment> findByPatientId(String patientId);
    List<PatientAppointment> findByAppointmentDate(String appointmentDate);
    long countByPatientId(String patientId);
    long countByDoctorNameAndAppointmentDateAndAppointmentTime(String doctorName, String appointmentDate, String appointmentTime);
    long countByDoctorNameAndAppointmentDate(String doctorName, String appointmentDate);

    @org.springframework.data.jpa.repository.Query("SELECT COALESCE(MAX(a.queueNumber), 0) FROM PatientAppointment a WHERE a.doctorName = :doctorName AND a.appointmentDate = :appointmentDate AND a.appointmentTime = :appointmentTime AND a.status != 'Cancelled' AND a.status != 'Rescheduled'")
    Integer findMaxQueueNumber(@org.springframework.data.repository.query.Param("doctorName") String doctorName, @org.springframework.data.repository.query.Param("appointmentDate") String appointmentDate, @org.springframework.data.repository.query.Param("appointmentTime") String appointmentTime);
}
