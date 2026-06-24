package com.hms.Backend.receptionist.repository;

import com.hms.Backend.receptionist.model.VisitorInquiry;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface VisitorInquiryRepository extends JpaRepository<VisitorInquiry, Long> {
    List<VisitorInquiry> findByStatus(String status);
    List<VisitorInquiry> findAllByOrderByCreatedAtDesc();
}
