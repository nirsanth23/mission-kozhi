package com.hms.Backend.admin.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import com.hms.Backend.admin.model.Pharmacist;

@Repository
public interface PharmacistRepository extends JpaRepository<Pharmacist, Long> {

  // Find all assigned pharmacist IDs
  @Query("SELECT p.pharmacistId FROM Pharmacist p WHERE p.pharmacistId IS NOT NULL")
  java.util.List<String> findAllPharmacistIds();

  // Find the most recently assigned pharmacist ID
  @Query(value = "SELECT pharmacist_id FROM pharmacists ORDER BY id DESC LIMIT 1", nativeQuery = true)
  String findLastPharmacistId();

  // Check if an email is already in use
  boolean existsByEmail(String email);

  // Check if a NIC is already in use
  boolean existsByNic(String nic);

  // Check if a phone number is already in use
  boolean existsByPhone(String phone);

  // Check if a license number is already in use
  boolean existsByLicenseNumber(String licenseNumber);

  // Find pharmacist by custom ID
  Optional<Pharmacist> findByPharmacistId(String pharmacistId);

  // Find pharmacist by email address
  Optional<Pharmacist> findByEmailIgnoreCase(String email);

  // Find the very first pharmacist record
  Optional<Pharmacist> findTopByOrderByIdAsc();
}
