package com.hms.Backend.admin.repository;

import com.hms.Backend.admin.model.Pharmacist;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface PharmacistRepository extends JpaRepository<Pharmacist, Long> {

  @Query(value = "SELECT pharmacist_id FROM pharmacists ORDER BY id DESC LIMIT 1", nativeQuery = true)
  String findLastPharmacistId();

  boolean existsByEmail(String email);

  boolean existsByNic(String nic);

  boolean existsByPhone(String phone);
}
