package com.hms.Backend.doctor.dto;

import lombok.Data;

@Data
public class DoctorVisitNoteCreateRequestDto {

    private String noteText;
    private java.util.List<DoctorVisitNoteAttachmentCreateDto> attachments;





}
