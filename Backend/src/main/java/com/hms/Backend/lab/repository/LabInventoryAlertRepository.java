package com.hms.Backend.lab.repository;

import com.hms.Backend.lab.model.LabInventoryAlert;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;

@Repository
public interface LabInventoryAlertRepository extends JpaRepository<LabInventoryAlert, Long> {
    List<LabInventoryAlert> findByLabCategoryAndIsAcknowledgedFalse(String lab);
    Optional<LabInventoryAlert> findByItemIdAndAlertTypeAndIsAcknowledgedFalse(Long itemId, String alertType);
    long countByLabCategoryAndIsAcknowledgedFalse(String lab);
    List<LabInventoryAlert> findByIsAcknowledgedFalse();
}
