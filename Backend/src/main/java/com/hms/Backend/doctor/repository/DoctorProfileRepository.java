package com.hms.Backend.doctor.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.hms.Backend.doctor.model.Doctor;

@Repository
public interface DoctorProfileRepository extends JpaRepository<Doctor, Long> {
    Optional<Doctor> findByDoctorCode(String doctorCode);
    Optional<Doctor> findByEmailAddress(String emailAddress);
    Optional<Doctor> findFirstByOrderByIdAsc();
}