package com.hms.Backend.admin.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import com.hms.Backend.admin.model.Pharmacist;

@Repository
public interface PharmacistRepository extends JpaRepository<Pharmacist, Long> {

  @Query(value = "SELECT pharmacist_id FROM pharmacists ORDER BY id DESC LIMIT 1", nativeQuery = true)
  String findLastPharmacistId();

  boolean existsByEmail(String email);

  boolean existsByNic(String nic);

  boolean existsByPhone(String phone);

  Optional<Pharmacist> findByPharmacistId(String pharmacistId);

  Optional<Pharmacist> findByEmailIgnoreCase(String email);

  Optional<Pharmacist> findTopByOrderByIdAsc();
}
