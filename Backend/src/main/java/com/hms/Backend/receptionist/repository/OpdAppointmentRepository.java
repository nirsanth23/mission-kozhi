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

    @Query("SELECT COUNT(o) FROM OpdAppointment o WHERE o.date = :date")
    long countByDate(@Param("date") String date);

    List<OpdAppointment> findByRoomNoIgnoreCaseAndDate(String roomNo, String date);
}
