package com.hms.Backend.receptionist.repository;

import com.hms.Backend.receptionist.model.LabTestPayment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.Optional;

@Repository
public interface LabTestPaymentRepository extends JpaRepository<LabTestPayment, Long> {
    Optional<LabTestPayment> findTopByOrderByIdDesc();

    @org.springframework.data.jpa.repository.Query("SELECT COALESCE(SUM(l.amount), 0.0) FROM LabTestPayment l")
    Double sumTotalAmount();

    @org.springframework.data.jpa.repository.Query("SELECT COALESCE(SUM(l.amount), 0.0) FROM LabTestPayment l WHERE l.date = :date")
    Double sumAmountByDate(@org.springframework.data.repository.query.Param("date") java.time.LocalDate date);
}
