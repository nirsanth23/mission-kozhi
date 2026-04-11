package com.hms.Backend.admin.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.hms.Backend.admin.model.AdminStaffDirectory;

public interface AdminStaffDirectoryRepository extends JpaRepository<AdminStaffDirectory, Long> {
    List<AdminStaffDirectory> findAllByOrderByStaffTypeAscStaffIdAsc();

    boolean existsByStaffTypeIgnoreCaseAndStaffIdIgnoreCase(String staffType, String staffId);
}
