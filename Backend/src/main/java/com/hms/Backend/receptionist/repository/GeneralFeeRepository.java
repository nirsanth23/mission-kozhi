package com.hms.Backend.receptionist.repository;

import com.hms.Backend.receptionist.model.GeneralFee;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

@Repository
public interface GeneralFeeRepository extends JpaRepository<GeneralFee, Long> {
    Optional<GeneralFee> findByInvoiceId(String invoiceId);
    List<GeneralFee> findByPatientId(String patientId);
    List<GeneralFee> findByPatientIdAndDate(String patientId, String date);
    List<GeneralFee> findByPatientIdAndDateAndDoctorNameAndDepartment(String patientId, String date, String doctorName, String department);
    List<GeneralFee> findByPatientIdAndDateAndDoctorNameAndAppointmentNoAndTime(String patientId, String date, String doctorName, Integer appointmentNo, String time);
    List<GeneralFee> findByDoctorNameAndDate(String doctorName, String date);

    @Modifying
    @Transactional
    @Query("UPDATE GeneralFee g SET g.appointmentNo = g.appointmentNo - 1 WHERE g.doctorName = :doctorName AND g.date = :date AND g.time = :time AND g.appointmentNo > :deletedNo")
    void decrementAppointmentNo(@Param("doctorName") String doctorName, @Param("date") String date, @Param("time") String time, @Param("deletedNo") Integer deletedNo);
}
