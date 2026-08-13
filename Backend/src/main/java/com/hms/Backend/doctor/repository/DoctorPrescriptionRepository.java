package com.hms.Backend.doctor.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.hms.Backend.doctor.model.DoctorPrescription;

public interface DoctorPrescriptionRepository extends JpaRepository<DoctorPrescription, Long> {

    Optional<DoctorPrescription> findByClientRequestId(String clientRequestId);

    List<DoctorPrescription> findAllByOrderBySentToPharmacyAtDesc();

    List<DoctorPrescription> findByStatusOrderBySentToPharmacyAtDesc(String status);

    List<DoctorPrescription> findByVisitIdOrderBySentToPharmacyAtDesc(Long visitId);

    List<DoctorPrescription> findByDoctorCodeOrderBySentToPharmacyAtDesc(String doctorCode);

    List<DoctorPrescription> findByPatientCodeOrderBySentToPharmacyAtDesc(String patientCode);
}
