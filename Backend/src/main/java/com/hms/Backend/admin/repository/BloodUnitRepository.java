package com.hms.Backend.admin.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.hms.Backend.admin.model.BloodUnit;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.Query;

@Repository
public interface BloodUnitRepository extends JpaRepository<BloodUnit, Long> {
    Optional<BloodUnit> findByUnitId(String unitId);

    @Query("SELECT b FROM BloodUnit b WHERE b.deleted IS NULL OR b.deleted = false ORDER BY b.id DESC")
    List<BloodUnit> findAllActiveUnits();
}
