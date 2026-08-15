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
    java.util.Optional<Bed> findByBedNumber(int bedNumber);
    List<Bed> findByWardId(Long wardId);
    java.util.Optional<Bed> findByWardIdAndBedNumber(Long wardId, int bedNumber);
    List<Bed> findByDepartmentId(Long departmentId);
    java.util.Optional<Bed> findByDepartmentIdAndBedNumber(Long departmentId, int bedNumber);

    List<Bed> findByBedNumber(int bedNumber);

    default Bed findByBedNumber(String bedNumberStr) {
        try {
            int num = Integer.parseInt(bedNumberStr.trim());
            List<Bed> results = findByBedNumber(num);
            return results.isEmpty() ? null : results.get(0);
        } catch (Exception e) {
            return null;
        }
    }
}
