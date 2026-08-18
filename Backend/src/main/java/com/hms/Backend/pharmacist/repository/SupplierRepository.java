package com.hms.Backend.pharmacist.repository;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import com.hms.Backend.pharmacist.model.Supplier;

@Repository
public interface SupplierRepository extends JpaRepository<Supplier, Long> {
    List<Supplier> findByStatusIgnoreCase(String status);
    List<Supplier> findByDeletedFalse();
    List<Supplier> findByStatusIgnoreCaseAndDeletedFalse(String status);
    Optional<Supplier> findByIdAndDeletedFalse(Long id);
}
