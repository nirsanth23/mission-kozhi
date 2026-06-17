package com.hms.Backend.receptionist.repository;

import com.hms.Backend.receptionist.model.PatientAppointment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface PatientAppointmentRepository extends JpaRepository<PatientAppointment, Long> {
    List<PatientAppointment> findByDoctorNameOrderByAppointmentDateAscAppointmentTimeAsc(String doctorName);
    List<PatientAppointment> findByDoctorName(String doctorName);
    List<PatientAppointment> findByDoctorNameAndAppointmentDate(String doctorName, String appointmentDate);
    List<PatientAppointment> findByDoctorNameInAndAppointmentDate(java.util.Collection<String> doctorNames, String appointmentDate);
    List<PatientAppointment> findByPatientId(String patientId);
    long countByPatientId(String patientId);
    long countByDoctorNameAndAppointmentDateAndAppointmentTime(String doctorName, String appointmentDate, String appointmentTime);
    long countByDoctorNameAndAppointmentDate(String doctorName, String appointmentDate);
}
