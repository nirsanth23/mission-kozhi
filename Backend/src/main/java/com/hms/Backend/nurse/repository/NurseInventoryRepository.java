package com.hms.Backend.nurse.repository;

import com.hms.Backend.nurse.model.NurseInventoryItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface NurseInventoryRepository extends JpaRepository<NurseInventoryItem, Long> {
}
