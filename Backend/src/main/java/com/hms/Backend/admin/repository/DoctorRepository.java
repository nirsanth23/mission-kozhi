package com.hms.Backend.admin.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import com.hms.Backend.admin.model.Doctor;

@Repository
public interface DoctorRepository extends JpaRepository<Doctor, Long> {
  java.util.Optional<Doctor> findByDoctorId(String doctorId);
  Optional<Doctor> findByEmailIgnoreCase(String email);
  Optional<Doctor> findTopByOrderByIdAsc();
  
  List<Doctor> findBySpecialization(String specialization);

  List<Doctor> findByNameContainingIgnoreCaseOrDoctorIdContainingIgnoreCase(String name, String doctorId);

  @Query("SELECT DISTINCT d.specialization FROM Doctor d")
  List<String> findDistinctSpecializations();

  @Query(value = "SELECT doctor_id FROM doctors ORDER BY id DESC LIMIT 1", nativeQuery = true)
  String findLastDoctorId();

  boolean existsByEmail(String email);

  boolean existsByNic(String nic);

  boolean existsByPhone(String phone);
}
