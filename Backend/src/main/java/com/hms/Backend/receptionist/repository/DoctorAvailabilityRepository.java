package com.hms.Backend.receptionist.repository;

import com.hms.Backend.receptionist.model.DoctorAvailability;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface DoctorAvailabilityRepository extends JpaRepository<DoctorAvailability, Long> {
    Optional<DoctorAvailability> findByDoctorIdAndAvailabilityDate(String doctorId, LocalDate availabilityDate);
    List<DoctorAvailability> findByAvailabilityDate(LocalDate availabilityDate);
    void deleteByDoctorIdAndAvailabilityDate(String doctorId, LocalDate availabilityDate);
}
