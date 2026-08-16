package com.hms.Backend.admin.repository;

import com.hms.Backend.admin.model.DoctorDutyOpd;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface DoctorDutyOpdRepository extends JpaRepository<DoctorDutyOpd, Long> {
    List<DoctorDutyOpd> findByUnitName(String unitName);
    void deleteByUnitName(String unitName);
}
