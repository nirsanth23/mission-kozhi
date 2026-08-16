package com.hms.Backend.admin.repository;

import com.hms.Backend.admin.model.DoctorDutyOt;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface DoctorDutyOtRepository extends JpaRepository<DoctorDutyOt, Long> {
    List<DoctorDutyOt> findByUnitName(String unitName);
    void deleteByUnitName(String unitName);
}
