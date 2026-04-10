package com.hms.Backend.admin.repository;

import com.hms.Backend.admin.model.Doctor;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface DoctorRepository extends JpaRepository<Doctor, Long> {
  java.util.Optional<Doctor> findByDoctorId(String doctorId);
  
  List<Doctor> findBySpecialization(String specialization);

  List<Doctor> findByNameContainingIgnoreCaseOrDoctorIdContainingIgnoreCase(String name, String doctorId);

  @Query(value = "SELECT doctor_id FROM doctors ORDER BY id DESC LIMIT 1", nativeQuery = true)
  String findLastDoctorId();

  boolean existsByEmail(String email);

  boolean existsByNic(String nic);

  boolean existsByPhone(String phone);
}
