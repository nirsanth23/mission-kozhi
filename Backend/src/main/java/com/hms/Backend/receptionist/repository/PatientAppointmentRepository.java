package com.hms.Backend.receptionist.repository;

import com.hms.Backend.receptionist.model.PatientAppointment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Repository
public interface PatientAppointmentRepository extends JpaRepository<PatientAppointment, Long> {
    List<PatientAppointment> findByDoctorDoctorIdOrderByAppointmentDateAscAppointmentTimeAsc(String doctorId);
    List<PatientAppointment> findByDoctor_Id(Long doctorId);
    List<PatientAppointment> findByDoctor_IdAndAppointmentDate(Long doctorId, String appointmentDate);
    List<PatientAppointment> findByDoctorDoctorIdInAndAppointmentDate(java.util.Collection<String> doctorIds, String appointmentDate);
    List<PatientAppointment> findByPatientPatientId(String patientId);
    long countByPatientPatientId(String patientId);
    long countByDoctor_IdAndAppointmentDateAndAppointmentTime(Long doctorId, String appointmentDate, String appointmentTime);
    long countByDoctorNameAndAppointmentDate(String doctorName, String appointmentDate);

    @Modifying
    @Transactional
    @Query("UPDATE PatientAppointment a SET a.appointmentNo = a.appointmentNo - 1 WHERE a.doctor.id = :doctorId AND a.appointmentDate = :date AND a.appointmentTime = :time AND a.appointmentNo > :deletedNo")
    void decrementAppointmentNo(@Param("doctorId") Long doctorId, @Param("date") String date, @Param("time") String time, @Param("deletedNo") Integer deletedNo);
}
