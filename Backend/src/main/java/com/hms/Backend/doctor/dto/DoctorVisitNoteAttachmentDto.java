package com.hms.Backend.doctor.dto;

import lombok.Data;

// Represents an image or document attached to a clinical note.
@Data
public class DoctorVisitNoteAttachmentDto {

    private Long id;
    private String fileName;
    private String fileType;
    private String fileDataUrl;











}
