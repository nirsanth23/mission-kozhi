package com.hms.Backend.doctor.dto;

public class DoctorVisitNoteCreateRequestDto {

    private String noteText;
    private java.util.List<DoctorVisitNoteAttachmentCreateDto> attachments;

    public String getNoteText() {
        return noteText;
    }

    public void setNoteText(String noteText) {
        this.noteText = noteText;
    }

    public java.util.List<DoctorVisitNoteAttachmentCreateDto> getAttachments() {
        return attachments;
    }

    public void setAttachments(java.util.List<DoctorVisitNoteAttachmentCreateDto> attachments) {
        this.attachments = attachments;
    }
}
