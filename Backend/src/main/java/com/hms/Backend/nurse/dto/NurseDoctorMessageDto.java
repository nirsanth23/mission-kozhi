package com.hms.Backend.nurse.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class NurseDoctorMessageDto {
    
    private Integer messageId;
    private String patientId;
    private Integer senderId;
    private String senderType;
    private Integer recipientId;
    private String recipientType;
    private String messageContent;
    private String messageType;
    private LocalDateTime sentAt;
    private LocalDateTime readAt;
    private Boolean isRead;
    private Boolean isUrgent;
    private String attachments;
    private LocalDateTime updatedAt;
}
