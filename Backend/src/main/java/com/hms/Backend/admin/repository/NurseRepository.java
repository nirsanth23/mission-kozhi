package com.hms.Backend.admin.repository;

import com.hms.Backend.admin.model.Nurse;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

@Repository
public interface NurseRepository extends JpaRepository<Nurse, Long> {

  // Find highest ID to generate the next one (e.g., HMS-NUR-005)
  @Query(value = "SELECT nurse_id FROM nurses ORDER BY id DESC LIMIT 1", nativeQuery = true)
  String findLastNurseId();
  java.util.Optional<Nurse> findByNurseId(String nurseId);

  boolean existsByEmail(String email);

  boolean existsByNic(String nic);

  boolean existsByPhone(String phone);
}
