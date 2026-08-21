package com.hms.Backend.pharmacist.repository;

import com.hms.Backend.pharmacist.model.MedicineStock;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface MedicineStockRepository extends JpaRepository<MedicineStock, Long> {
    List<MedicineStock> findByVendorBatchId(String vendorBatchId);
    List<MedicineStock> findByMedicineId(Long medicineId);
}