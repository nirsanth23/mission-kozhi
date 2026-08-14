package com.hms.Backend.lab.service;

import com.hms.Backend.admin.model.LabTechnician;
import com.hms.Backend.admin.repository.LabTechnicianRepository;
import com.hms.Backend.lab.dto.InternalMessageDto;
import com.hms.Backend.lab.dto.SendMessageRequest;
import com.hms.Backend.lab.model.InternalMessage;
import com.hms.Backend.lab.repository.InternalMessageRepository;
import com.hms.Backend.login.repository.UserRepository;
import jakarta.mail.internet.MimeMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.server.ResponseStatusException;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class LabMessagingAndEmailTest {

    @InjectMocks private LabMessageService labMessageService;
    @InjectMocks private LabEmailService labEmailService;

    @Mock private InternalMessageRepository messageRepository;
    @Mock private LabTechnicianRepository labTechnicianRepository;
    @Mock private UserRepository userRepository;
    @Mock private JavaMailSender mailSender;

    private void setupSecurityContext(String username) {
        Authentication auth = mock(Authentication.class);
        when(auth.getName()).thenReturn(username);
        SecurityContext context = mock(SecurityContext.class);
        when(context.getAuthentication()).thenReturn(auth);
        SecurityContextHolder.setContext(context);
    }

    @Test
    void testSendMessage_RecipientNotFound_ThrowsException() {
        setupSecurityContext("techA");
        SendMessageRequest request = new SendMessageRequest();
        request.setReceiverUsername("techB");
        request.setBody("Hello");

        when(labTechnicianRepository.findByLabTechId("techA")).thenReturn(Optional.empty());
        when(labTechnicianRepository.findByLabTechId("techB")).thenReturn(Optional.empty());

        ResponseStatusException ex = assertThrows(ResponseStatusException.class, () -> {
            labMessageService.sendMessage(request);
        });

        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatusCode());
        assertEquals("Recipient not found", ex.getReason());
    }

    @Test
    void testSendMessage_EmptyBody_ThrowsException() {
        setupSecurityContext("techA");
        SendMessageRequest request = new SendMessageRequest();
        request.setReceiverUsername("techB");
        request.setBody(""); // Empty body

        LabTechnician receiver = new LabTechnician();
        receiver.setLabTechId("techB");

        LabTechnician sender = new LabTechnician();
        sender.setLabTechId("techA");

        when(labTechnicianRepository.findByLabTechId("techA")).thenReturn(Optional.of(sender));
        when(labTechnicianRepository.findByLabTechId("techB")).thenReturn(Optional.of(receiver));

        ResponseStatusException ex = assertThrows(ResponseStatusException.class, () -> {
            labMessageService.sendMessage(request);
        });

        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatusCode());
        assertEquals("Message body cannot be empty", ex.getReason());
    }

    @Test
    void testGetMessage_AccessDenied_ThrowsException() {
        setupSecurityContext("techOther");
        InternalMessage msg = new InternalMessage();
        msg.setId(5L);
        msg.setSenderUsername("techA");
        msg.setReceiverUsername("techB");

        when(messageRepository.findById(5L)).thenReturn(Optional.of(msg));

        ResponseStatusException ex = assertThrows(ResponseStatusException.class, () -> {
            labMessageService.getMessage(5L);
        });

        assertEquals(HttpStatus.FORBIDDEN, ex.getStatusCode());
    }

    @Test
    void testDeleteMessage_SenderRole_DeletesCorrectly() {
        setupSecurityContext("techA");
        InternalMessage msg = new InternalMessage();
        msg.setId(5L);
        msg.setSenderUsername("techA");
        msg.setReceiverUsername("techB");

        when(messageRepository.findById(5L)).thenReturn(Optional.of(msg));

        labMessageService.deleteMessage(5L);

        assertTrue(msg.getIsDeletedBySender());
        verify(messageRepository, times(1)).save(msg);
    }

    @Test
    void testLabEmailService_SendsMailSafely() {
        try {
            java.lang.reflect.Field fromField = LabEmailService.class.getDeclaredField("fromEmail");
            fromField.setAccessible(true);
            fromField.set(labEmailService, "test@hms.com");
        } catch (Exception e) {
            fail(e);
        }

        MimeMessage mockMsg = mock(MimeMessage.class);
        when(mailSender.createMimeMessage()).thenReturn(mockMsg);

        // Verify no exception breaks validation if sending fails
        doThrow(new RuntimeException("SMTP Server Unavailable")).when(mailSender).send(any(MimeMessage.class));

        assertDoesNotThrow(() -> {
            labEmailService.sendLabReportToPatient("patient@nest.com", "Alice Smith", "Urine Culture", "/tmp/report.pdf");
        });
    }
}
