package com.hms.Backend.doctor.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.hms.Backend.doctor.model.DoctorMedicine;

public interface DoctorMedicineRepository extends JpaRepository<DoctorMedicine, Long> {

    List<DoctorMedicine> findByActiveTrueOrderByMedicineCodeAsc();

    List<DoctorMedicine> findByActiveTrueAndMedicineCodeContainingIgnoreCaseOrActiveTrueAndMedicineNameContainingIgnoreCaseOrderByMedicineCodeAsc(
        String codeQuery,
        String nameQuery
    );

    boolean existsByMedicineCodeIgnoreCase(String medicineCode);
}
