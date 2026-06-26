package com.hms.Backend.admin.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import com.hms.Backend.admin.model.DisposalRecord;
import java.util.List;

@Repository
public interface DisposalRecordRepository extends JpaRepository<DisposalRecord, Long> {
    List<DisposalRecord> findAllByOrderByDisposedAtDesc();
}
