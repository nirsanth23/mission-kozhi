package com.hms.Backend.admin.repository;

import com.hms.Backend.admin.model.Receptionist;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

@Repository
public interface ReceptionistRepository extends JpaRepository<Receptionist, Long> {

  @Query(value = "SELECT receptionist_id FROM receptionists ORDER BY id DESC LIMIT 1", nativeQuery = true)
  String findLastReceptionistId();

  boolean existsByEmail(String email);

  boolean existsByNic(String nic);

  boolean existsByPhone(String phone);

  java.util.Optional<Receptionist> findByReceptionistId(String receptionistId);
}
