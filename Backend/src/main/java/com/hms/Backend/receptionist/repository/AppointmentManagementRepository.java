package com.hms.Backend.receptionist.repository;

import com.hms.Backend.receptionist.model.PatientAppointment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AppointmentManagementRepository extends JpaRepository<PatientAppointment, String> {

    List<PatientAppointment> findByAppointmentDateOrderByAppointmentTimeAsc(String date);

    @Query("SELECT a FROM PatientAppointment a WHERE a.appointmentDate = :date AND a.department = :dept")
    List<PatientAppointment> findByDateAndDepartment(@Param("date") String date, @Param("dept") String dept);

    List<PatientAppointment> findByStatus(String status);

    List<PatientAppointment> findByAppointmentDateAndStatus(String date, String status);

    long countByAppointmentDateAndStatus(String date, String status);

    long countByAppointmentDate(String date);

    List<PatientAppointment> findAllByOrderByAppointmentDateDescAppointmentTimeAsc();
}
