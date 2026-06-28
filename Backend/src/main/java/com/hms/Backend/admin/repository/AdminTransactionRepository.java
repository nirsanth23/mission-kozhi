package com.hms.Backend.admin.repository;

import com.hms.Backend.admin.model.AdminTransaction;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface AdminTransactionRepository extends JpaRepository<AdminTransaction, Long>, JpaSpecificationExecutor<AdminTransaction> {
    
    Page<AdminTransaction> findAllByOrderByTransactionDateDesc(Pageable pageable);
    
    @Query("SELECT COALESCE(SUM(t.amount), 0) FROM AdminTransaction t WHERE t.type = 'PAYMENT' AND t.status = 'Completed' AND t.transactionDate >= :startOfDay")
    BigDecimal sumCompletedPaymentsSince(@Param("startOfDay") LocalDateTime startOfDay);
    
    @Query("SELECT t FROM AdminTransaction t WHERE t.type = 'PAYMENT' AND t.status = 'Completed' AND t.transactionDate >= :since ORDER BY t.transactionDate ASC")
    List<AdminTransaction> findCompletedPaymentsSince(@Param("since") LocalDateTime since);
}
