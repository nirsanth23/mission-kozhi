package com.hms.Backend.lab.dto;

import lombok.*;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SendMessageRequest {
    private String receiverUsername;
    private String subject;
    private String body;
    private Long parentMessageId;
}
