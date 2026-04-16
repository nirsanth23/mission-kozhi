package com.hms.Backend.admin.repository;

import com.hms.Backend.admin.model.LabTechnician;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

@Repository
public interface LabTechnicianRepository extends JpaRepository<LabTechnician, Long> {

  @Query(value = "SELECT lab_tech_id FROM lab_technicians ORDER BY id DESC LIMIT 1", nativeQuery = true)
  String findLastLabTechId();

  boolean existsByEmail(String email);

  boolean existsByNic(String nic);

  boolean existsByPhone(String phone);

  java.util.Optional<LabTechnician> findByLabTechId(String labTechId);
}
