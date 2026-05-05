package com.hms.Backend.doctor.dto;

import lombok.Data;

import java.time.LocalDateTime;

// Represents a single clinical observation or note written by the doctor.
@Data
public class DoctorVisitNoteDto {

    private Long id;
    private String noteText;
    private LocalDateTime createdAt;
    private java.util.List<DoctorVisitNoteAttachmentDto> attachments;











}
