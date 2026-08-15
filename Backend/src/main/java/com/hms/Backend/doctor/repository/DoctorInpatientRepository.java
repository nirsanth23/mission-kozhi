package com.hms.Backend.doctor.repository;

import com.hms.Backend.doctor.model.DoctorInpatient;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface DoctorInpatientRepository extends JpaRepository<DoctorInpatient, Long> {
    Optional<DoctorInpatient> findFirstByPatientIdAndStatusOrderByIdDesc(String patientId, String status);
    Optional<DoctorInpatient> findFirstByPatientIdOrderByIdDesc(String patientId);

    @org.springframework.data.jpa.repository.Query("""
        SELECT i FROM DoctorInpatient i
        WHERE i.ward = :ward
        AND LOWER(i.status) NOT IN ('discharged', 'cancelled', 'completed', 'transferred_out')
        ORDER BY i.admissionDate DESC
    """)
    java.util.List<DoctorInpatient> findActiveByWard(@org.springframework.data.repository.query.Param("ward") String ward);

    @org.springframework.data.jpa.repository.Query("""
        SELECT i FROM DoctorInpatient i
        WHERE i.ward IN :wards
        AND LOWER(i.status) NOT IN ('discharged', 'cancelled', 'completed', 'transferred_out')
        ORDER BY i.admissionDate DESC
    """)
    java.util.List<DoctorInpatient> findActiveByWardsIn(@org.springframework.data.repository.query.Param("wards") java.util.List<String> wards);
    
    @org.springframework.data.jpa.repository.Query("""
        SELECT i FROM DoctorInpatient i
        WHERE LOWER(i.status) NOT IN ('discharged', 'cancelled', 'completed', 'transferred_out')
        ORDER BY i.admissionDate DESC
    """)
    java.util.List<DoctorInpatient> findActive();

    java.util.List<DoctorInpatient> findByDoctorId(String doctorId);
}
