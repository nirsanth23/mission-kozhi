package com.hms.Backend.admin.repository;

import com.hms.Backend.admin.model.Receptionist;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

@Repository
public interface ReceptionistRepository extends JpaRepository<Receptionist, Long> {

  // Find all assigned receptionist IDs
  @Query("SELECT r.receptionistId FROM Receptionist r WHERE r.receptionistId IS NOT NULL")
  java.util.List<String> findAllReceptionistIds();

  // Find the most recently assigned receptionist ID
  @Query(value = "SELECT receptionist_id FROM receptionists ORDER BY id DESC LIMIT 1", nativeQuery = true)
  String findLastReceptionistId();

  // Check if an email is already in use
  boolean existsByEmail(String email);

  // Check if a NIC is already in use
  boolean existsByNic(String nic);

  // Check if a phone number is already in use
  boolean existsByPhone(String phone);

  // Find receptionist by custom ID
  java.util.Optional<Receptionist> findByReceptionistId(String receptionistId);
}
