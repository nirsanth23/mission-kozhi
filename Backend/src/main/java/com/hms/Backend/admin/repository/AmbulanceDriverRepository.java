package com.hms.Backend.admin.repository;

import com.hms.Backend.admin.model.AmbulanceDriver;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface AmbulanceDriverRepository extends JpaRepository<AmbulanceDriver, Long> {
    List<AmbulanceDriver> findByStatus(String status);
    Optional<AmbulanceDriver> findByLicenseNumber(String licenseNumber);
}
