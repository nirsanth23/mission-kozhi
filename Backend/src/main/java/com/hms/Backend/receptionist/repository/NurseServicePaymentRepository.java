package com.hms.Backend.receptionist.repository;

import com.hms.Backend.receptionist.model.NurseServicePayment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.Optional;

@Repository
public interface NurseServicePaymentRepository extends JpaRepository<NurseServicePayment, Long> {
    Optional<NurseServicePayment> findTopByOrderByIdDesc();

    @org.springframework.data.jpa.repository.Query("SELECT COALESCE(SUM(n.amount), 0.0) FROM NurseServicePayment n")
    Double sumTotalAmount();

    @org.springframework.data.jpa.repository.Query("SELECT COALESCE(SUM(n.amount), 0.0) FROM NurseServicePayment n WHERE n.date = :date")
    Double sumAmountByDate(@org.springframework.data.repository.query.Param("date") java.time.LocalDate date);
}
