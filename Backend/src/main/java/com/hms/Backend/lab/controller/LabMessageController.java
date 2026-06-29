package com.hms.Backend.lab.controller;

import com.hms.Backend.lab.dto.InternalMessageDto;
import com.hms.Backend.lab.dto.SendMessageRequest;
import com.hms.Backend.lab.service.LabMessageService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/lab/messages")
@RequiredArgsConstructor
@PreAuthorize("hasRole('LAB_TECHNICIAN')")
public class LabMessageController {

    private final LabMessageService messageService;

    @GetMapping("/inbox")
    public ResponseEntity<List<InternalMessageDto>> getInbox() {
        return ResponseEntity.ok(messageService.getInbox());
    }

    @GetMapping("/sent")
    public ResponseEntity<List<InternalMessageDto>> getSent() {
        return ResponseEntity.ok(messageService.getSent());
    }

    @GetMapping("/unread-count")
    public ResponseEntity<Map<String, Long>> getUnreadCount() {
        return ResponseEntity.ok(messageService.getUnreadCount());
    }

    @GetMapping("/{id}")
    public ResponseEntity<InternalMessageDto> getMessage(@PathVariable Long id) {
        return ResponseEntity.ok(messageService.getMessage(id));
    }

    @GetMapping("/thread/{parentId}")
    public ResponseEntity<List<InternalMessageDto>> getThread(@PathVariable Long parentId) {
        return ResponseEntity.ok(messageService.getThread(parentId));
    }

    @PostMapping("/send")
    public ResponseEntity<InternalMessageDto> sendMessage(@RequestBody SendMessageRequest request) {
        return ResponseEntity.ok(messageService.sendMessage(request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteMessage(@PathVariable Long id) {
        messageService.deleteMessage(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/colleagues")
    public ResponseEntity<List<Map<String, String>>> getColleagues() {
        return ResponseEntity.ok(messageService.getColleagues());
    }
}
