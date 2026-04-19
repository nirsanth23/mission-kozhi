package com.hms.Backend.nurse.repository;

import com.hms.Backend.nurse.model.NurseDoctorMessage;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface NurseDoctorMessageRepository extends JpaRepository<NurseDoctorMessage, Integer> {
    
    List<NurseDoctorMessage> findByPatientIdOrderBySentAtDesc(String patientId);
    
    List<NurseDoctorMessage> findByRecipientIdAndRecipientTypeOrderBySentAtDesc(Integer recipientId, String recipientType);
    
    @Query("SELECT m FROM NurseDoctorMessage m WHERE m.recipientId = :recipientId AND m.isRead = false")
    List<NurseDoctorMessage> findUnreadMessages(@Param("recipientId") Integer recipientId);
    
    List<NurseDoctorMessage> findBySenderIdAndSenderTypeOrderBySentAtDesc(Integer senderId, String senderType);
    
    @Query("SELECT m FROM NurseDoctorMessage m WHERE m.patientId = :patientId AND m.senderType = 'DOCTOR' ORDER BY m.sentAt DESC")
    List<NurseDoctorMessage> findDoctorMessagesForPatient(@Param("patientId") String patientId);
    
    @Query("SELECT m FROM NurseDoctorMessage m WHERE m.patientId = :patientId AND m.senderType = 'NURSE' ORDER BY m.sentAt DESC")
    List<NurseDoctorMessage> findNurseMessagesForPatient(@Param("patientId") String patientId);
}
