package com.hms.Backend.admin.repository;

import com.hms.Backend.admin.model.Bed;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface BedRepository extends JpaRepository<Bed, Long> {
    List<Bed> findByWardUnit(String wardUnit);
    List<Bed> findByWardUnitIn(List<String> wardUnits);
    java.util.Optional<Bed> findByWardUnitAndBedNumber(String wardUnit, int bedNumber);
    
    @org.springframework.data.jpa.repository.Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    java.util.Optional<Bed> findWithLockByWardUnitAndBedNumber(String wardUnit, int bedNumber);

    java.util.Optional<Bed> findByBedNumber(int bedNumber);
    List<Bed> findByWardId(Long wardId);
    java.util.Optional<Bed> findByWardIdAndBedNumber(Long wardId, int bedNumber);
    List<Bed> findByDepartmentId(Long departmentId);
    java.util.Optional<Bed> findByDepartmentIdAndBedNumber(Long departmentId, int bedNumber);

    java.util.Optional<Bed> findFirstByPatientId(String patientId);
    java.util.List<Bed> findByPatientId(String patientId);

    default Bed findByBedNumber(String bedNumberStr) {
        try {
            int num = Integer.parseInt(bedNumberStr.trim());
            return findByBedNumber(num).orElse(null);
        } catch (Exception e) {
            return null;
        }
    }
}
