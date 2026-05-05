package com.hms.Backend.lab.repository;

import com.hms.Backend.lab.model.LabInventoryItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface LabInventoryItemRepository extends JpaRepository<LabInventoryItem, Long> {
    List<LabInventoryItem> findByLabCategory(String labCategory);
    List<LabInventoryItem> findByLabCategoryAndStatus(String labCategory, String status);
    List<LabInventoryItem> findByExpiryDateBefore(LocalDate date);
    List<LabInventoryItem> findByCurrentQuantityLessThanEqualAndStatus(BigDecimal threshold, String status);
    Optional<LabInventoryItem> findByItemCode(String code);
}
