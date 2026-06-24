package com.hms.Backend.receptionist.repository;

import com.hms.Backend.receptionist.model.RescheduleCancel;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface RescheduleCancelRepository extends JpaRepository<RescheduleCancel, Long> {
    List<RescheduleCancel> findByAppointmentId(String appointmentId);
}
