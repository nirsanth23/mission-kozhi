package com.hms.Backend.lab.service;

import com.hms.Backend.admin.repository.LabTechnicianRepository;
import com.hms.Backend.login.repository.UserRepository;
import com.hms.Backend.lab.dto.InternalMessageDto;
import com.hms.Backend.lab.dto.SendMessageRequest;
import com.hms.Backend.lab.model.InternalMessage;
import com.hms.Backend.lab.repository.InternalMessageRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class LabMessageService {

    private final InternalMessageRepository messageRepository;
    private final LabTechnicianRepository labTechnicianRepository;
    private final UserRepository userRepository;

    private String currentUsername() {
        return SecurityContextHolder.getContext().getAuthentication().getName();
    }

    private String resolveFullName(String username) {
        return labTechnicianRepository.findByLabTechId(username)
            .map(t -> t.getName() != null ? t.getName() : username)
            .orElse(username);
    }

    private List<InternalMessageDto> groupByThread(List<InternalMessage> messages) {
        java.util.Map<Long, InternalMessage> latestByThread = new java.util.LinkedHashMap<>();
        for (InternalMessage msg : messages) {
            Long threadId = msg.getParentMessageId() != null ? msg.getParentMessageId() : msg.getId();
            if (!latestByThread.containsKey(threadId)) {
                latestByThread.put(threadId, msg);
            }
        }
        return latestByThread.values().stream().map(this::toDto).collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<InternalMessageDto> getInbox() {
        return groupByThread(messageRepository.findInbox(currentUsername()));
    }

    @Transactional(readOnly = true)
    public List<InternalMessageDto> getSent() {
        return groupByThread(messageRepository.findSent(currentUsername()));
    }

    @Transactional(readOnly = true)
    public Map<String, Long> getUnreadCount() {
        return Map.of("count", messageRepository.countUnread(currentUsername()));
    }

    @Transactional
    public InternalMessageDto getMessage(Long id) {
        String username = currentUsername();
        InternalMessage msg = messageRepository.findById(id)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        // Verify access
        if (!msg.getSenderUsername().equals(username) && !msg.getReceiverUsername().equals(username)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Access denied");
        }
        // Mark as read if receiver
        if (msg.getReceiverUsername().equals(username) && !msg.getIsRead()) {
            msg.setIsRead(true);
            msg.setReadAt(LocalDateTime.now());
            messageRepository.save(msg);
        }
        return toDto(msg);
    }

    @Transactional
    public List<InternalMessageDto> getThread(Long parentId) {
        String username = currentUsername();
        List<InternalMessage> threadMsgs = messageRepository.findThread(parentId);
        
        boolean changed = false;
        for (InternalMessage m : threadMsgs) {
            if (m.getReceiverUsername().equals(username) && !m.getIsRead()) {
                m.setIsRead(true);
                m.setReadAt(LocalDateTime.now());
                messageRepository.save(m);
                changed = true;
            }
        }
        
        return threadMsgs.stream()
            .filter(m -> !m.getIsDeletedBySender() || !m.getSenderUsername().equals(username))
            .filter(m -> !m.getIsDeletedByReceiver() || !m.getReceiverUsername().equals(username))
            .map(this::toDto)
            .collect(Collectors.toList());
    }

    @Transactional
    public InternalMessageDto sendMessage(SendMessageRequest request) {
        String username = currentUsername();
        String senderName = resolveFullName(username);
        String receiverName = resolveFullName(request.getReceiverUsername());

        // Validate receiver exists
        labTechnicianRepository.findByLabTechId(request.getReceiverUsername())
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Recipient not found"));

        if (request.getBody() == null || request.getBody().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Message body cannot be empty");
        }

        InternalMessage msg = InternalMessage.builder()
            .senderUsername(username)
            .senderName(senderName)
            .senderRole("LAB_TECHNICIAN")
            .receiverUsername(request.getReceiverUsername())
            .receiverName(receiverName)
            .receiverRole("LAB_TECHNICIAN")
            .subject(request.getSubject() != null ? request.getSubject() : "(No Subject)")
            .body(request.getBody().trim())
            .parentMessageId(request.getParentMessageId())
            .build();

        return toDto(messageRepository.save(msg));
    }

    @Transactional
    public void deleteMessage(Long id) {
        String username = currentUsername();
        InternalMessage msg = messageRepository.findById(id)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        if (msg.getSenderUsername().equals(username)) {
            msg.setIsDeletedBySender(true);
        } else if (msg.getReceiverUsername().equals(username)) {
            msg.setIsDeletedByReceiver(true);
        } else {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        }
        messageRepository.save(msg);
    }

    @Transactional(readOnly = true)
    public List<Map<String, String>> getColleagues() {
        String username = currentUsername();
        return labTechnicianRepository.findAll().stream()
            .filter(t -> !t.getLabTechId().equals(username))
            .map(t -> Map.of(
                "username", t.getLabTechId(),
                "name", t.getName() != null ? t.getName() : t.getLabTechId(),
                "labTechId", t.getLabTechId() != null ? t.getLabTechId() : "",
                "profilePic", t.getProfilePic() != null ? t.getProfilePic() : ""
            ))
            .collect(Collectors.toList());
    }

    private InternalMessageDto toDto(InternalMessage m) {
        return InternalMessageDto.builder()
            .id(m.getId())
            .senderUsername(m.getSenderUsername())
            .senderName(m.getSenderName())
            .receiverUsername(m.getReceiverUsername())
            .receiverName(m.getReceiverName())
            .subject(m.getSubject())
            .body(m.getBody())
            .isRead(m.getIsRead())
            .sentAt(m.getSentAt())
            .readAt(m.getReadAt())
            .parentMessageId(m.getParentMessageId())
            .build();
    }
}
