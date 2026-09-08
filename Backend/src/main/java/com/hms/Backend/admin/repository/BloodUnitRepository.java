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

    boolean existsByUnitId(String unitId);

    /**
     * Every unit_id currently held, including soft-deleted rows. unit_id carries a unique
     * constraint that a soft delete does not release, so the next free code has to be
     * chosen against this list rather than against findAllActiveUnits().
     */
    @Query("SELECT b.unitId FROM BloodUnit b")
    List<String> findAllUnitIds();

    @Query("SELECT b FROM BloodUnit b WHERE b.deleted IS NULL OR b.deleted = false ORDER BY b.id DESC")
    List<BloodUnit> findAllActiveUnits();
}
