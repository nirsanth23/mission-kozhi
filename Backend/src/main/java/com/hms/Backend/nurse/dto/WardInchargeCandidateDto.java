package com.hms.Backend.nurse.dto;

import lombok.Data;

@Data
public class WardInchargeCandidateDto {
    private String nurseId;
    private String name;
    private String currentWorkType;
    private boolean isIncharge;
}
