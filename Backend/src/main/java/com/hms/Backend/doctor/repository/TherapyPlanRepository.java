package com.hms.Backend.doctor.repository;

import com.hms.Backend.doctor.model.TherapyPlan;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface TherapyPlanRepository extends JpaRepository<TherapyPlan, Long> {

    List<TherapyPlan> findByDoctorCodeOrderByCreatedAtDesc(String doctorCode);

    List<TherapyPlan> findByPatientCodeOrderByCreatedAtDesc(String patientCode);

    List<TherapyPlan> findAllByOrderByCreatedAtDesc();
}
