package com.hms.Backend.lab.model;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "internal_messages")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class InternalMessage {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "sender_username", nullable = false, length = 120)
    private String senderUsername;

    @Column(name = "sender_name", length = 150)
    private String senderName;

    @Column(name = "sender_role", length = 60)
    @Builder.Default
    private String senderRole = "LAB_TECHNICIAN";

    @Column(name = "receiver_username", nullable = false, length = 120)
    private String receiverUsername;

    @Column(name = "receiver_name", length = 150)
    private String receiverName;

    @Column(name = "receiver_role", length = 60)
    @Builder.Default
    private String receiverRole = "LAB_TECHNICIAN";

    @Column(name = "subject", length = 255)
    private String subject;

    @Column(name = "body", columnDefinition = "TEXT", nullable = false)
    private String body;

    @Column(name = "is_read")
    @Builder.Default
    private Boolean isRead = false;

    @Column(name = "read_at")
    private LocalDateTime readAt;

    @Column(name = "sent_at", nullable = false)
    @Builder.Default
    private LocalDateTime sentAt = LocalDateTime.now();

    @Column(name = "parent_message_id")
    private Long parentMessageId;

    @Column(name = "is_deleted_by_sender")
    @Builder.Default
    private Boolean isDeletedBySender = false;

    @Column(name = "is_deleted_by_receiver")
    @Builder.Default
    private Boolean isDeletedByReceiver = false;
}
