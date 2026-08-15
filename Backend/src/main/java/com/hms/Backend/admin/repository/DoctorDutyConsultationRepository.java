package com.hms.Backend.admin.repository;

import com.hms.Backend.admin.model.DoctorDutyConsultation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface DoctorDutyConsultationRepository extends JpaRepository<DoctorDutyConsultation, Long> {
    List<DoctorDutyConsultation> findByDoctorNameIgnoreCaseAndSpecializationIgnoreCase(String doctorName, String specialization);
    List<DoctorDutyConsultation> findByDoctorNameIgnoreCase(String doctorName);
    Optional<DoctorDutyConsultation> findByDoctorNameIgnoreCaseAndSpecializationIgnoreCaseAndDayOfWeekIgnoreCase(String doctorName, String specialization, String dayOfWeek);
    void deleteByDoctorNameIgnoreCaseAndSpecializationIgnoreCase(String doctorName, String specialization);
}
