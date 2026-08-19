package com.hms.Backend.admin.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import com.hms.Backend.admin.model.Doctor;

@Repository
public interface DoctorRepository extends JpaRepository<Doctor, Long> {
  // Find doctor by custom ID
  java.util.Optional<Doctor> findByDoctorId(String doctorId);
  // Find doctor by email address
  Optional<Doctor> findByEmailIgnoreCase(String email);
  // Find the very first doctor record
  Optional<Doctor> findTopByOrderByIdAsc();
  
  // Find doctors by specialization
  List<Doctor> findBySpecialization(String specialization);

  // Search doctors by partial name or ID
  List<Doctor> findByNameContainingIgnoreCaseOrDoctorIdContainingIgnoreCase(String name, String doctorId);

  // Find a doctor by exact name (case-insensitive)
  Optional<Doctor> findByNameIgnoreCase(String name);

  // Get a list of unique specializations
  @Query("SELECT DISTINCT d.specialization FROM Doctor d")
  List<String> findDistinctSpecializations();

  // Find all assigned doctor IDs
  @Query("SELECT d.doctorId FROM Doctor d WHERE d.doctorId IS NOT NULL")
  List<String> findAllDoctorIds();

  // Find the most recently assigned doctor ID
  @Query(value = "SELECT doctor_id FROM doctors ORDER BY id DESC LIMIT 1", nativeQuery = true)
  String findLastDoctorId();

  // Check if an email is already in use
  boolean existsByEmail(String email);

  // Check if a NIC is already in use
  boolean existsByNic(String nic);

  // Check if a phone number is already in use
  boolean existsByPhone(String phone);

  // Check if a license number is already in use
  boolean existsByLicenseNumber(String licenseNumber);
}
