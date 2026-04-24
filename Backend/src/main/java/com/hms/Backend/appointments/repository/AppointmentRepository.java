package com.hms.Backend.appointments.repository;

import com.hms.Backend.appointments.model.Appointment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Repository
public interface AppointmentRepository extends JpaRepository<Appointment, Long> {
    List<Appointment> findByDoctorDoctorIdOrderByAppointmentDateAscAppointmentTimeAsc(String doctorId);
    List<Appointment> findByDoctor_Id(Long doctorId);
    List<Appointment> findByDoctor_IdAndAppointmentDate(Long doctorId, String appointmentDate);
    List<Appointment> findByPatientNic(String nic);
    long countByPatientNic(String nic);
    long countByDoctor_IdAndAppointmentDateAndAppointmentTime(Long doctorId, String appointmentDate, String appointmentTime);
    long countByDoctorNameAndAppointmentDate(String doctorName, String appointmentDate);

    @Modifying
    @Transactional
    @Query("UPDATE Appointment a SET a.appointmentNo = a.appointmentNo - 1 WHERE a.doctor.id = :doctorId AND a.appointmentDate = :date AND a.appointmentTime = :time AND a.appointmentNo > :deletedNo")
    void decrementAppointmentNo(@Param("doctorId") Long doctorId, @Param("date") String date, @Param("time") String time, @Param("deletedNo") Integer deletedNo);
}
