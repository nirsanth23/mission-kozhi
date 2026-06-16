package com.hms.Backend.receptionist.repository;

import com.hms.Backend.receptionist.model.Billing;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface BillingRepository extends JpaRepository<Billing, Long> {
    Optional<Billing> findByTransactionId(String transactionId);

    // Sum of amounts for a specific status
    @Query("SELECT SUM(b.amount) FROM Billing b WHERE LOWER(b.status) = LOWER(:status)")
    Double sumAmountByStatus(@Param("status") String status);

    // Count of transactions created between two timestamps
    long countByCreatedAtBetween(LocalDateTime start, LocalDateTime end);

    // Count of all insurance transactions
    @Query("SELECT COUNT(b) FROM Billing b WHERE LOWER(b.method) LIKE CONCAT('%', LOWER(:insuranceKeyword), '%')")
    long countInsuranceTransactions(@Param("insuranceKeyword") String insuranceKeyword);

    // Count of completed insurance transactions
    @Query("SELECT COUNT(b) FROM Billing b WHERE LOWER(b.method) LIKE CONCAT('%', LOWER(:insuranceKeyword), '%') AND LOWER(b.status) = 'completed'")
    long countCompletedInsuranceTransactions(@Param("insuranceKeyword") String insuranceKeyword);

    // Count of declined insurance transactions
    @Query("SELECT COUNT(b) FROM Billing b WHERE LOWER(b.method) LIKE CONCAT('%', LOWER(:insuranceKeyword), '%') AND LOWER(b.status) = 'declined'")
    long countDeclinedInsuranceTransactions(@Param("insuranceKeyword") String insuranceKeyword);

    // Sum of completed insurance amounts
    @Query("SELECT SUM(b.amount) FROM Billing b WHERE LOWER(b.method) LIKE CONCAT('%', LOWER(:insuranceKeyword), '%') AND LOWER(b.status) = 'completed'")
    Double sumCompletedInsuranceAmount(@Param("insuranceKeyword") String insuranceKeyword);

    // Sum of pending insurance amounts
    @Query("SELECT SUM(b.amount) FROM Billing b WHERE LOWER(b.method) LIKE CONCAT('%', LOWER(:insuranceKeyword), '%') AND LOWER(b.status) = 'pending'")
    Double sumPendingInsuranceAmount(@Param("insuranceKeyword") String insuranceKeyword);

    // Find all sorted by id descending
    List<Billing> findAllByOrderByIdDesc();

    // Sum of completed amounts between two dates (for month-over-month comparison)
    @Query("SELECT SUM(b.amount) FROM Billing b WHERE LOWER(b.status) = 'completed' AND b.createdAt >= :start AND b.createdAt < :end")
    Double sumCompletedAmountBetween(@Param("start") LocalDateTime start, @Param("end") LocalDateTime end);
}
