package com.hms.Backend.pharmacist.repository;

import com.hms.Backend.pharmacist.model.Prescription;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;

public interface PrescriptionRepository extends JpaRepository<Prescription, Long> {
    List<Prescription> findByStatusOrderBySentToPharmacyAtDesc(String status);
    List<Prescription> findByStatusInOrderBySentToPharmacyAtDesc(List<String> statuses);

    @Query("SELECT DISTINCT p FROM Prescription p JOIN p.items i WHERE LOWER(i.medicineName) = LOWER(:name) OR LOWER(i.medicineCode) = LOWER(:code)")
    List<Prescription> findByMedicineNameOrCode(@Param("name") String name, @Param("code") String code);

    @Query("SELECT COALESCE(SUM(p.billedAmount), 0) FROM Prescription p WHERE (p.deleted IS NULL OR p.deleted = false) AND (p.status = 'DISPENSED' OR p.status = 'FINISHED' OR p.status = 'COMPLETED') AND (p.updatedAt >= :startOfDay OR p.sentToPharmacyAt >= :startOfDay)")
    java.math.BigDecimal sumTodayFinishedBilledAmount(@Param("startOfDay") java.time.LocalDateTime startOfDay);

    @Query("SELECT COALESCE(SUM(p.billedAmount), 0) FROM Prescription p WHERE (p.deleted IS NULL OR p.deleted = false) AND (p.updatedAt >= :startOfDay OR p.sentToPharmacyAt >= :startOfDay)")
    java.math.BigDecimal sumTodayPharmacyBilledAmount(@Param("startOfDay") java.time.LocalDateTime startOfDay);

    @Query("SELECT COALESCE(SUM(p.billedAmount), 0) FROM Prescription p WHERE (p.deleted IS NULL OR p.deleted = false) AND (p.status = 'DISPENSED' OR p.status = 'FINISHED' OR p.status = 'COMPLETED')")
    java.math.BigDecimal sumFinishedBilledAmount();

    @Query("SELECT COALESCE(SUM(p.billedAmount), 0) FROM Prescription p WHERE (p.deleted IS NULL OR p.deleted = false)")
    java.math.BigDecimal sumTotalPharmacyBilledAmount();
}