package com.hms.Backend.nurse.repository;

import com.hms.Backend.nurse.model.SurgeryNursingEvent;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface SurgeryNursingEventRepository extends JpaRepository<SurgeryNursingEvent, Long> {
    List<SurgeryNursingEvent> findBySurgeryIdOrderByEventTimeAsc(Long surgeryId);
}
