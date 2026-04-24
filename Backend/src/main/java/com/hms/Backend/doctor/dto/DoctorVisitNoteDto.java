package com.hms.Backend.doctor.dto;

import java.time.LocalDateTime;

public class DoctorVisitNoteDto {

    private Long id;
    private String noteText;
    private LocalDateTime createdAt;
    private java.util.List<DoctorVisitNoteAttachmentDto> attachments;

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getNoteText() {
        return noteText;
    }

    public void setNoteText(String noteText) {
        this.noteText = noteText;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public java.util.List<DoctorVisitNoteAttachmentDto> getAttachments() {
        return attachments;
    }

    public void setAttachments(java.util.List<DoctorVisitNoteAttachmentDto> attachments) {
        this.attachments = attachments;
    }
}
