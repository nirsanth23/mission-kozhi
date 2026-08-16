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
}