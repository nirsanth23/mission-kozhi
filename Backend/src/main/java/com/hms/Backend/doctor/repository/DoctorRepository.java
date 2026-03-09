package com.hms.Backend.doctor.repository;

import com.hms.Backend.doctor.model.Doctor;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface DoctorRepository extends JpaRepository<Doctor, Long> {

  // Search doctors whose name OR doctorId contains the search term
  // (case-insensitive)
  List<Doctor> findByNameContainingIgnoreCaseOrDoctorIdContainingIgnoreCase(String name, String doctorId);
}
