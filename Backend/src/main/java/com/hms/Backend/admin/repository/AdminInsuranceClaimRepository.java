package com.hms.Backend.admin.repository;

import com.hms.Backend.admin.enums.ClaimStatus;
import com.hms.Backend.admin.model.AdminInsuranceClaim;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Repository
public interface AdminInsuranceClaimRepository extends JpaRepository<AdminInsuranceClaim, Long> {

    @Query("SELECT c FROM AdminInsuranceClaim c WHERE " +
           "(:search IS NULL OR LOWER(c.claimNumber) LIKE LOWER(CONCAT('%', :search, '%')) OR LOWER(c.patientName) LIKE LOWER(CONCAT('%', :search, '%')) OR LOWER(c.patientId) LIKE LOWER(CONCAT('%', :search, '%'))) AND " +
           "(:status IS NULL OR c.status = :status) AND " +
           "(:provider IS NULL OR LOWER(c.providerName) LIKE LOWER(CONCAT('%', :provider, '%'))) AND " +
           "(cast(:fromDate as timestamp) IS NULL OR c.createdAt >= :fromDate) AND " +
           "(cast(:toDate as timestamp) IS NULL OR c.createdAt <= :toDate)")
    Page<AdminInsuranceClaim> searchClaims(
            @Param("search") String search,
            @Param("status") ClaimStatus status,
            @Param("provider") String provider,
            @Param("fromDate") LocalDateTime fromDate,
            @Param("toDate") LocalDateTime toDate,
            Pageable pageable
    );

    long countByStatus(ClaimStatus status);

    @Query("SELECT COALESCE(SUM(c.claimedAmount), 0) FROM AdminInsuranceClaim c")
    BigDecimal sumTotalClaimedAmount();

    @Query("SELECT COALESCE(SUM(c.approvedAmount), 0) FROM AdminInsuranceClaim c")
    BigDecimal sumTotalApprovedAmount();

    @Query("SELECT COALESCE(SUM(c.rejectedAmount), 0) FROM AdminInsuranceClaim c")
    BigDecimal sumTotalRejectedAmount();
    
    boolean existsByClaimNumber(String claimNumber);
}
