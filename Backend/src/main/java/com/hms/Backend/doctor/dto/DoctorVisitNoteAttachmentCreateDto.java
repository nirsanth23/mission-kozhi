package com.hms.Backend.doctor.dto;

import lombok.Data;

// Payload for uploading a file or image to a patient's visit notes.
@Data
public class DoctorVisitNoteAttachmentCreateDto {

    private String fileName;
    private String fileType;
    private String fileDataUrl;








}
