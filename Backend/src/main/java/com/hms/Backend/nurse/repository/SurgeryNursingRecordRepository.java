package com.hms.Backend.nurse.repository;

import com.hms.Backend.nurse.model.SurgeryNursingRecord;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface SurgeryNursingRecordRepository extends JpaRepository<SurgeryNursingRecord, Long> {
    Optional<SurgeryNursingRecord> findBySurgeryId(Long surgeryId);
}
