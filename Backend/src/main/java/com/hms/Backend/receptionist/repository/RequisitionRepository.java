package com.hms.Backend.receptionist.repository;

import com.hms.Backend.receptionist.model.InventoryItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface RequisitionRepository extends JpaRepository<InventoryItem.Requisition, Long> {
    List<InventoryItem.Requisition> findAllByOrderByCreatedAtDesc();
}
