package com.hms.Backend.receptionist.repository;

import com.hms.Backend.receptionist.model.OpdAppointment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface OpdAppointmentRepository extends JpaRepository<OpdAppointment, Long> {
    List<OpdAppointment> findAllByOrderByIdDesc();

    @Query(value = "SELECT * FROM opd_appointments WHERE appointment_id ~ '^API[0-9]+$' ORDER BY CAST(SUBSTRING(appointment_id, 4) AS INTEGER) DESC LIMIT 1", nativeQuery = true)
    java.util.Optional<OpdAppointment> findLastAppointmentByNumericId();

    @Query("SELECT COUNT(o) FROM OpdAppointment o WHERE o.date = :date")
    long countByDate(@Param("date") String date);

    List<OpdAppointment> findByRoomNoIgnoreCaseAndDate(String roomNo, String date);
}
