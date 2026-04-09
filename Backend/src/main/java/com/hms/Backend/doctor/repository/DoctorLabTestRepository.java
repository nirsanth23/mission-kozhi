package com.hms.Backend.doctor.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.hms.Backend.doctor.model.DoctorLabTest;

public interface DoctorLabTestRepository extends JpaRepository<DoctorLabTest, Long> {

    boolean existsByTestCodeIgnoreCase(String testCode);

    List<DoctorLabTest> findByActiveTrueOrderByTestCodeAsc();

    List<DoctorLabTest> findByActiveTrueAndTestCodeContainingIgnoreCaseOrActiveTrueAndTestNameContainingIgnoreCaseOrderByTestCodeAsc(
        String testCode,
        String testName
    );
}
