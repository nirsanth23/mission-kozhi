package com.hms.Backend.receptionist.repository;

import com.hms.Backend.receptionist.model.PatientAppointment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

/**
 * Repository for Appointment Management page queries.
 * Reuses the existing 'appointments' table via PatientAppointment entity.
 */
@Repository
public interface AppointmentManagementRepository extends JpaRepository<PatientAppointment, Long> {

    // All appointments for a specific date
    List<PatientAppointment> findByAppointmentDateOrderByAppointmentTimeAsc(String date);

    // All appointments for a specific date and department (via doctor specialization)
    @Query("SELECT a FROM PatientAppointment a WHERE a.appointmentDate = :date AND a.doctor.specialization = :dept")
    List<PatientAppointment> findByDateAndDepartment(@Param("date") String date, @Param("dept") String dept);

    // Appointments by status
    List<PatientAppointment> findByStatus(String status);

    // Appointments for a specific date and status
    List<PatientAppointment> findByAppointmentDateAndStatus(String date, String status);

    // Count by date and status
    long countByAppointmentDateAndStatus(String date, String status);

    // Count all appointments for a date
    long countByAppointmentDate(String date);

    // Appointments by doctor id and date range (for timeline)
    @Query("SELECT a FROM PatientAppointment a WHERE a.doctor.id = :doctorId AND a.appointmentDate BETWEEN :from AND :to")
    List<PatientAppointment> findByDoctorAndDateRange(
        @Param("doctorId") Long doctorId,
        @Param("from") String from,
        @Param("to") String to
    );
}
