package com.hms.Backend.admin.repository;

import com.hms.Backend.admin.model.AmbulanceVehicle;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface AmbulanceVehicleRepository extends JpaRepository<AmbulanceVehicle, Long> {
    List<AmbulanceVehicle> findByStatus(String status);
    Optional<AmbulanceVehicle> findByPlateNumber(String plateNumber);
}
