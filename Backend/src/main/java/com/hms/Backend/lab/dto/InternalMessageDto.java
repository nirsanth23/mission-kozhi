package com.hms.Backend.lab.dto;

import lombok.*;
import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class InternalMessageDto {
    private Long id;
    private String senderUsername;
    private String senderName;
    private String receiverUsername;
    private String receiverName;
    private String subject;
    private String body;
    private Boolean isRead;
    private LocalDateTime sentAt;
    private LocalDateTime readAt;
    private Long parentMessageId;
}
