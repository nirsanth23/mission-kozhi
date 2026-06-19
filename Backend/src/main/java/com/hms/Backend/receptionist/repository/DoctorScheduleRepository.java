package com.hms.Backend.receptionist.repository;

import com.hms.Backend.receptionist.model.DoctorSchedule;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface DoctorScheduleRepository extends JpaRepository<DoctorSchedule, Long> {
    Optional<DoctorSchedule> findByDoctorIdAndAvailabilityDate(String doctorId, LocalDate availabilityDate);
    List<DoctorSchedule> findByAvailabilityDate(LocalDate availabilityDate);
    void deleteByDoctorIdAndAvailabilityDate(String doctorId, LocalDate availabilityDate);
}
