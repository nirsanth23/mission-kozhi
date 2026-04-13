package com.hms.Backend.pharmacist.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.hms.Backend.pharmacist.model.MedicineGroup;

public interface MedicineGroupRepository extends JpaRepository<MedicineGroup, Long> {
}
