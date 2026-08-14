package com.hms.Backend.receptionist.repository;

import com.hms.Backend.receptionist.model.OpdAppointment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface OpdAppointmentRepository extends JpaRepository<OpdAppointment, Long> {
    List<OpdAppointment> findAllByOrderByIdDesc();
}
