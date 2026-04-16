package com.hms.Backend.nurse.service;

import com.hms.Backend.nurse.dto.NurseDoctorMessageDto;
import com.hms.Backend.nurse.dto.NurseTransferApprovalDto;
import com.hms.Backend.nurse.model.NurseDoctorMessage;
import com.hms.Backend.nurse.model.NurseTransferApproval;
import com.hms.Backend.nurse.repository.NurseDoctorMessageRepository;
import com.hms.Backend.nurse.repository.NurseTransferApprovalRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
public class NurseDoctorCoordinationService {
    
    private final NurseDoctorMessageRepository messageRepository;
    private final NurseTransferApprovalRepository transferApprovalRepository;
    
    // ═══════════════════════════════════════════
    //  MESSAGING
    // ═══════════════════════════════════════════
    
    /**
     * Send message from nurse to doctor
     */
    public NurseDoctorMessageDto sendMessageFromNurse(NurseDoctorMessageDto dto) {
        NurseDoctorMessage message = new NurseDoctorMessage();
        message.setPatientId(dto.getPatientId());
        message.setSenderId(dto.getSenderId());
        message.setSenderType("NURSE");
        message.setRecipientId(dto.getRecipientId());
        message.setRecipientType("DOCTOR");
        message.setMessageContent(dto.getMessageContent());
        message.setMessageType(dto.getMessageType());
        message.setIsUrgent(dto.getIsUrgent() != null ? dto.getIsUrgent() : false);
        message.setIsRead(false);
        message.setSentAt(LocalDateTime.now());
        
        NurseDoctorMessage saved = messageRepository.save(message);
        return convertToDto(saved);
    }
    
    /**
     * Get messages for a patient (both directions)
     */
    public List<NurseDoctorMessageDto> getPatientConversation(String patientId) {
        return messageRepository.findByPatientIdOrderBySentAtDesc(patientId)
            .stream()
            .map(this::convertToDto)
            .collect(Collectors.toList());
    }
    
    /**
     * Get unread messages for recipient
     */
    public List<NurseDoctorMessageDto> getUnreadMessages(Integer recipientId) {
        return messageRepository.findUnreadMessages(recipientId)
            .stream()
            .map(this::convertToDto)
            .collect(Collectors.toList());
    }
    
    /**
     * Mark message as read
     */
    public NurseDoctorMessageDto markMessageAsRead(Integer messageId) {
        NurseDoctorMessage message = messageRepository.findById(messageId)
            .orElseThrow(() -> new RuntimeException("Message not found"));
        
        message.setIsRead(true);
        message.setReadAt(LocalDateTime.now());
        
        NurseDoctorMessage updated = messageRepository.save(message);
        return convertToDto(updated);
    }
    
    /**
     * Get urgent messages for nurse
     */
    public List<NurseDoctorMessageDto> getUrgentMessages(Integer nurseId) {
        List<NurseDoctorMessage> messages = messageRepository.findByRecipientIdAndRecipientTypeOrderBySentAtDesc(nurseId, "NURSE");
        return messages.stream()
            .filter(NurseDoctorMessage::getIsUrgent)
            .map(this::convertToDto)
            .collect(Collectors.toList());
    }
    
    // ═══════════════════════════════════════════
    //  TRANSFER APPROVAL WORKFLOW
    // ═══════════════════════════════════════════
    
    /**
     * Request patient transfer with doctor approval
     */
    public NurseTransferApprovalDto requestTransferApproval(NurseTransferApprovalDto dto) {
        NurseTransferApproval approval = new NurseTransferApproval();
        approval.setTransferId(dto.getTransferId());
        approval.setPatientId(dto.getPatientId());
        approval.setRequestedByNurseId(dto.getRequestedByNurseId());
        approval.setApprovalDoctorId(dto.getApprovalDoctorId());
        approval.setApprovalStatus("Pending");
        approval.setTransferReason(dto.getTransferReason());
        approval.setRequestedAt(LocalDateTime.now());
        
        NurseTransferApproval saved = transferApprovalRepository.save(approval);
        return convertTransferToDto(saved);
    }
    
    /**
     * Get pending transfer approvals for doctor
     */
    public List<NurseTransferApprovalDto> getPendingTransfersForDoctor(Integer doctorId) {
        return transferApprovalRepository.findByApprovalDoctorIdOrderByRequestedAtDesc(doctorId)
            .stream()
            .filter(t -> "Pending".equals(t.getApprovalStatus()))
            .map(this::convertTransferToDto)
            .collect(Collectors.toList());
    }
    
    /**
     * Approve transfer request
     */
    public NurseTransferApprovalDto approveTransfer(Integer transferApprovalId, String comments) {
        NurseTransferApproval approval = transferApprovalRepository.findById(transferApprovalId)
            .orElseThrow(() -> new RuntimeException("Transfer approval not found"));
        
        approval.setApprovalStatus("Approved");
        approval.setApprovedAt(LocalDateTime.now());
        approval.setDoctorComments(comments);
        approval.setUpdatedAt(LocalDateTime.now());
        
        NurseTransferApproval updated = transferApprovalRepository.save(approval);
        return convertTransferToDto(updated);
    }
    
    /**
     * Reject transfer request
     */
    public NurseTransferApprovalDto rejectTransfer(Integer transferApprovalId, String reason, String comments) {
        NurseTransferApproval approval = transferApprovalRepository.findById(transferApprovalId)
            .orElseThrow(() -> new RuntimeException("Transfer approval not found"));
        
        approval.setApprovalStatus("Rejected");
        approval.setRejectionReason(reason);
        approval.setDoctorComments(comments);
        approval.setUpdatedAt(LocalDateTime.now());
        
        NurseTransferApproval updated = transferApprovalRepository.save(approval);
        return convertTransferToDto(updated);
    }
    
    /**
     * Mark transfer as completed
     */
    public NurseTransferApprovalDto completeTransfer(Integer transferApprovalId) {
        NurseTransferApproval approval = transferApprovalRepository.findById(transferApprovalId)
            .orElseThrow(() -> new RuntimeException("Transfer approval not found"));
        
        approval.setCompletionStatus("Completed");
        approval.setCompletedAt(LocalDateTime.now());
        approval.setUpdatedAt(LocalDateTime.now());
        
        NurseTransferApproval updated = transferApprovalRepository.save(approval);
        return convertTransferToDto(updated);
    }
    
    /**
     * Get transfer approval history for patient
     */
    public List<NurseTransferApprovalDto> getTransferHistoryForPatient(String patientId) {
        return transferApprovalRepository.findByPatientIdOrderByRequestedAtDesc(patientId)
            .stream()
            .map(this::convertTransferToDto)
            .collect(Collectors.toList());
    }
    
    /**
     * Get transfer approval history for nurse
     */
    public List<NurseTransferApprovalDto> getTransferHistoryForNurse(Integer nurseId) {
        return transferApprovalRepository.findByRequestedByNurseIdOrderByRequestedAtDesc(nurseId)
            .stream()
            .map(this::convertTransferToDto)
            .collect(Collectors.toList());
    }
    
    // ═══════════════════════════════════════════
    //  CONVERSION METHODS
    // ═══════════════════════════════════════════
    
    private NurseDoctorMessageDto convertToDto(NurseDoctorMessage message) {
        NurseDoctorMessageDto dto = new NurseDoctorMessageDto();
        dto.setMessageId(message.getMessageId());
        dto.setPatientId(message.getPatientId());
        dto.setSenderId(message.getSenderId());
        dto.setSenderType(message.getSenderType());
        dto.setRecipientId(message.getRecipientId());
        dto.setRecipientType(message.getRecipientType());
        dto.setMessageContent(message.getMessageContent());
        dto.setMessageType(message.getMessageType());
        dto.setSentAt(message.getSentAt());
        dto.setReadAt(message.getReadAt());
        dto.setIsRead(message.getIsRead());
        dto.setIsUrgent(message.getIsUrgent());
        dto.setAttachments(message.getAttachments());
        dto.setUpdatedAt(message.getUpdatedAt());
        return dto;
    }
    
    private NurseTransferApprovalDto convertTransferToDto(NurseTransferApproval approval) {
        NurseTransferApprovalDto dto = new NurseTransferApprovalDto();
        dto.setTransferApprovalId(approval.getTransferApprovalId());
        dto.setTransferId(approval.getTransferId());
        dto.setPatientId(approval.getPatientId());
        dto.setRequestedByNurseId(approval.getRequestedByNurseId());
        dto.setApprovalDoctorId(approval.getApprovalDoctorId());
        dto.setApprovalStatus(approval.getApprovalStatus());
        dto.setRequestedAt(approval.getRequestedAt());
        dto.setApprovedAt(approval.getApprovedAt());
        dto.setRejectionReason(approval.getRejectionReason());
        dto.setDoctorComments(approval.getDoctorComments());
        dto.setTransferReason(approval.getTransferReason());
        dto.setCompletedAt(approval.getCompletedAt());
        dto.setCompletionStatus(approval.getCompletionStatus());
        dto.setUpdatedAt(approval.getUpdatedAt());
        return dto;
    }
}
