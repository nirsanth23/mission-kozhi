package com.hms.Backend.nurse.dto;

import lombok.Data;

@Data
public class WardInchargeUpdateRequest {
    private String date; // YYYY-MM-DD
    private Long shiftId;
    private String wardCode;
    private String nurseId; // The new incharge nurse id
}
