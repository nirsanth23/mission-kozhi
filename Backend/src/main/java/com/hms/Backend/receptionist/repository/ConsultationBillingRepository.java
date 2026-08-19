package com.hms.Backend.receptionist.repository;

import com.hms.Backend.receptionist.model.ConsultationBilling;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

import java.util.Optional;

@Repository
public interface ConsultationBillingRepository extends JpaRepository<ConsultationBilling, Long> {
    List<ConsultationBilling> findAllByOrderByIdDesc();
    Optional<ConsultationBilling> findFirstByOrderByIdDesc();
    
    Optional<ConsultationBilling> findByAppointmentId(String appointmentId);
    
    void deleteByAppointmentId(String appointmentId);

    @org.springframework.data.jpa.repository.Query("SELECT COALESCE(SUM(c.amount), 0.0) FROM ConsultationBilling c")
    Double sumTotalAmount();

    @org.springframework.data.jpa.repository.Query("SELECT COALESCE(SUM(c.amount), 0.0) FROM ConsultationBilling c WHERE c.date = :date")
    Double sumAmountByDate(@org.springframework.data.repository.query.Param("date") java.time.LocalDate date);
}
