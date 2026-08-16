package com.hms.Backend.admin.repository;

import com.hms.Backend.admin.model.DoctorDutyIcu;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface DoctorDutyIcuRepository extends JpaRepository<DoctorDutyIcu, Long> {
    List<DoctorDutyIcu> findByUnitName(String unitName);
    void deleteByUnitName(String unitName);
}
