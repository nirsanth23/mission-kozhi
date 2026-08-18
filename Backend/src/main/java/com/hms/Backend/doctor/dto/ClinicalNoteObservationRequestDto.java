package com.hms.Backend.doctor.dto;

import lombok.Data;
import java.util.List;

@Data
public class ClinicalNoteObservationRequestDto {
    private String notes;
    private List<ClinicalNoteAttachmentDto> attachments;
}
