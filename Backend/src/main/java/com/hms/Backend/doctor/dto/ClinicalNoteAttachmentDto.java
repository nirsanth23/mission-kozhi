package com.hms.Backend.doctor.dto;

import lombok.Data;

@Data
public class ClinicalNoteAttachmentDto {
    private String fileName;
    private String fileType;
    private String fileData;
}
