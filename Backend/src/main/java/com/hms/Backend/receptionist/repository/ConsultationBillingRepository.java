package com.hms.Backend.receptionist.repository;

import com.hms.Backend.receptionist.model.ConsultationBilling;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ConsultationBillingRepository extends JpaRepository<ConsultationBilling, Long> {
    List<ConsultationBilling> findAllByOrderByIdDesc();
}
