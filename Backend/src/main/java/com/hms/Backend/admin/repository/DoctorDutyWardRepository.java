package com.hms.Backend.admin.repository;

import com.hms.Backend.admin.model.DoctorDutyWard;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface DoctorDutyWardRepository extends JpaRepository<DoctorDutyWard, Long> {
    List<DoctorDutyWard> findByUnitName(String unitName);
    void deleteByUnitName(String unitName);
}
