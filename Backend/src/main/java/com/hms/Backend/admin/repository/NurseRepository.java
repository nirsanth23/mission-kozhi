package com.hms.Backend.admin.repository;

import com.hms.Backend.admin.model.Nurse;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

@Repository
public interface NurseRepository extends JpaRepository<Nurse, Long> {

  // Find all assigned nurse IDs
  @Query("SELECT n.nurseId FROM Nurse n WHERE n.nurseId IS NOT NULL")
  java.util.List<String> findAllNurseIds();

  // Find the most recently assigned nurse ID
  @Query(value = "SELECT nurse_id FROM nurses ORDER BY id DESC LIMIT 1", nativeQuery = true)
  String findLastNurseId();
  // Find nurse by custom ID
  java.util.Optional<Nurse> findByNurseId(String nurseId);

  // Check if an email is already in use
  boolean existsByEmail(String email);

  // Check if a NIC is already in use
  boolean existsByNic(String nic);

  // Check if a phone number is already in use
  boolean existsByPhone(String phone);
}
