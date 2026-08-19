package com.hms.Backend.admin.repository;

import com.hms.Backend.admin.model.LabTechnician;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

@Repository
public interface LabTechnicianRepository extends JpaRepository<LabTechnician, Long> {

  // Find all assigned lab tech IDs
  @Query("SELECT l.labTechId FROM LabTechnician l WHERE l.labTechId IS NOT NULL")
  java.util.List<String> findAllLabTechIds();

  // Find the most recently assigned lab tech ID
  @Query(value = "SELECT lab_tech_id FROM lab_technicians ORDER BY id DESC LIMIT 1", nativeQuery = true)
  String findLastLabTechId();

  // Check if an email is already in use
  boolean existsByEmail(String email);

  // Check if a NIC is already in use
  boolean existsByNic(String nic);

  // Check if a phone number is already in use
  boolean existsByPhone(String phone);

  // Find lab technician by custom ID
  java.util.Optional<LabTechnician> findByLabTechId(String labTechId);
}
