package com.hms.Backend.admin.repository;

import com.hms.Backend.admin.model.Report;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface ReportRepository extends JpaRepository<Report, Long> {
    java.util.List<Report> findByGeneratedByContaining(String keyword);
}
