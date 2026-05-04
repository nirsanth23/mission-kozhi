package com.hms.Backend.doctor.dto;

import lombok.Data;

import java.time.LocalDateTime;

@Data
public class DoctorVisitNoteDto {

    private Long id;
    private String noteText;
    private LocalDateTime createdAt;
    private java.util.List<DoctorVisitNoteAttachmentDto> attachments;











}
