package com.hms.Backend.receptionist.repository;

import com.hms.Backend.receptionist.model.LabBilling;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface LabBillingRepository extends JpaRepository<LabBilling, Long> {
    List<LabBilling> findAllByOrderByIdDesc();

    @org.springframework.data.jpa.repository.Query("SELECT COALESCE(SUM(l.amount), 0.0) FROM LabBilling l")
    Double sumTotalAmount();

    @org.springframework.data.jpa.repository.Query("SELECT COALESCE(SUM(l.amount), 0.0) FROM LabBilling l WHERE l.date = :date")
    Double sumAmountByDate(@org.springframework.data.repository.query.Param("date") java.time.LocalDate date);
}
