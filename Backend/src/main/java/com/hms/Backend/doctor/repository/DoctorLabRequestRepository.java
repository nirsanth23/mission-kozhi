package com.hms.Backend.doctor.repository;

import com.hms.Backend.doctor.model.DoctorLabRequest;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface DoctorLabRequestRepository extends JpaRepository<DoctorLabRequest, Long> {
    List<DoctorLabRequest> findByDoctorIdOrderByCreatedAtDesc(Long doctorId);
}
