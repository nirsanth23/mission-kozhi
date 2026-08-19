package com.hms.Backend.lab.repository;

import com.hms.Backend.lab.model.LabInventoryTransaction;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface LabInventoryTransactionRepository extends JpaRepository<LabInventoryTransaction, Long> {
    List<LabInventoryTransaction> findByItemIdOrderByPerformedAtDesc(Long itemId);
    List<LabInventoryTransaction> findByLabCategoryAndPerformedAtBetween(String lab, LocalDateTime from, LocalDateTime to);
    List<LabInventoryTransaction> findByTestCodeAndPerformedAtBetween(String testCode, LocalDateTime from, LocalDateTime to);
    List<LabInventoryTransaction> findByTransactionTypeAndPerformedAtBetween(String type, LocalDateTime from, LocalDateTime to);
    boolean existsByItemIdAndRequestItemIdAndTransactionType(Long itemId, Long requestItemId, String transactionType);
}
