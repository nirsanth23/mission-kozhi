package com.hms.Backend.admin.repository;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.hms.Backend.admin.model.AdminInventoryMedicineStock;

@Repository
public interface AdminInventoryMedicineStockRepository extends JpaRepository<AdminInventoryMedicineStock, Long> {
    List<AdminInventoryMedicineStock> findByAdminMedicineId(Long adminMedicineId);
    List<AdminInventoryMedicineStock> findByBatchId(String batchId);
}
