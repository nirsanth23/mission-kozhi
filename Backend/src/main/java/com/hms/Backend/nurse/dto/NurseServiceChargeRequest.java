package com.hms.Backend.nurse.dto;

import lombok.Data;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

@Data
public class NurseServiceChargeRequest {
    @NotBlank
    private String patientId;

    @NotBlank
    private String patientType; // INPATIENT or OUTPATIENT

    @NotBlank
    private String serviceId; // Note: Frontend sends serviceId, but NurseExtraService stores serviceType. The controller will resolve this.

    @NotNull
    @Min(1)
    private Integer quantity;

    private String notes;

    private Long dressingRequestId;
}
