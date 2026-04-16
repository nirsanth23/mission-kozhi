package com.hms.Backend.doctor.repository;

import com.hms.Backend.doctor.model.DoctorLabTest;
import com.hms.Backend.lab.model.enums.LabCategory;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface DoctorLabTestRepository extends JpaRepository<DoctorLabTest, Long> {

    List<DoctorLabTest> findByActiveTrueOrderByTestCodeAsc();

    List<DoctorLabTest> findByActiveTrueAndLabCategoryOrderByTestCodeAsc(LabCategory labCategory);

    Optional<DoctorLabTest> findByTestCodeIgnoreCase(String testCode);

    boolean existsByTestCodeIgnoreCase(String testCode);

    List<DoctorLabTest> findByActiveTrueAndTestCodeContainingIgnoreCaseOrActiveTrueAndTestNameContainingIgnoreCaseOrderByTestCodeAsc(
            String testCode, String testName);
}
