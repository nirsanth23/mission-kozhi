package com.hms.Backend.doctor.repository;

import com.hms.Backend.doctor.model.PatientDietPlan;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface PatientDietPlanRepository extends JpaRepository<PatientDietPlan, Long> {
    List<PatientDietPlan> findByDoctorIdOrderByIdDesc(String doctorId);
}
