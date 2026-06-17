package com.hms.Backend.receptionist.repository;

import com.hms.Backend.receptionist.model.InventoryItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface StockMovementRepository extends JpaRepository<InventoryItem.StockMovement, Long> {
    List<InventoryItem.StockMovement> findAllByOrderByCreatedAtDesc();
}
