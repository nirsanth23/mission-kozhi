package com.hms.Backend.doctor.dto;

import lombok.Data;

// Payload sent when a doctor adds a new clinical note to a visit.
@Data
public class DoctorVisitNoteCreateRequestDto {

    private String noteText;
    private java.util.List<DoctorVisitNoteAttachmentCreateDto> attachments;





}
