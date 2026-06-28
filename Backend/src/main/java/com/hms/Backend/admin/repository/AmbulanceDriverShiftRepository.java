package com.hms.Backend.admin.repository;

import com.hms.Backend.admin.model.AmbulanceDriverShift;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface AmbulanceDriverShiftRepository extends JpaRepository<AmbulanceDriverShift, Long> {
    List<AmbulanceDriverShift> findByDriverId(Long driverId);
    List<AmbulanceDriverShift> findByShiftDate(LocalDate shiftDate);
    List<AmbulanceDriverShift> findByDriverIdAndShiftDate(Long driverId, LocalDate shiftDate);
}
