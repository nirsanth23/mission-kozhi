package com.hms.Backend.nurse.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDateTime;

@Entity
@Table(name = "nurse_doctor_message")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class NurseDoctorMessage {
    
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer messageId;
    
    @Column(nullable = false)
    private String patientId;
    
    @Column(nullable = false)
    private Integer senderId;  // Nurse or Doctor ID
    
    @Column(nullable = false, length = 10)
    private String senderType;  // "NURSE" or "DOCTOR"
    
    @Column(nullable = false)
    private Integer recipientId;  // Doctor or Nurse ID
    
    @Column(nullable = false, length = 10)
    private String recipientType;  // "NURSE" or "DOCTOR"
    
    @Column(nullable = false, length = 500)
    private String messageContent;
    
    @Column(length = 50)
    private String messageType;  // "TRANSFER_REQUEST", "OBSERVATION", "TEST_RESULT", "ALERT"
    
    @Column(nullable = false, columnDefinition = "TIMESTAMP DEFAULT CURRENT_TIMESTAMP")
    private LocalDateTime sentAt;
    
    @Column
    private LocalDateTime readAt;
    
    @Column(columnDefinition = "BOOLEAN DEFAULT false")
    private Boolean isRead;
    
    @Column(columnDefinition = "BOOLEAN DEFAULT false")
    private Boolean isUrgent;
    
    @Column(length = 500)
    private String attachments;
    
    @Column(columnDefinition = "TIMESTAMP DEFAULT CURRENT_TIMESTAMP")
    private LocalDateTime updatedAt;
}
