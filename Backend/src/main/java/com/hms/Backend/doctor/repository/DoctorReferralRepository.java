package com.hms.Backend.doctor.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.hms.Backend.doctor.model.DoctorReferral;

public interface DoctorReferralRepository extends JpaRepository<DoctorReferral, Long> {

    List<DoctorReferral> findByReferredToDoctorCodeOrderByCreatedAtDesc(String referredToDoctorCode);

    List<DoctorReferral> findByReferredByDoctorCodeOrderByCreatedAtDesc(String referredByDoctorCode);

    List<DoctorReferral> findByVisitIdOrderByCreatedAtDesc(Long visitId);

    List<DoctorReferral> findByPatientCodeOrderByCreatedAtDesc(String patientCode);
}
