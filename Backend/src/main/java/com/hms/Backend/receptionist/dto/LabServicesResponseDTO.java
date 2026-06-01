package com.hms.Backend.receptionist.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class LabServicesResponseDTO {
    private Long id;
    private String patientId;
    private String patientName;
    private String serviceType;
    private LocalDateTime serviceDate;
    private BigDecimal totalPrice;
    private String status;
    private String type; // NURSE or LAB
    private String staffName; // nurseName or technicianName
    private String doctorName; // for lab
    private String labCategory; // for lab
    private String details; // for nurse
    private Integer quantity; // for nurse
    private String paidDate; // YYYY-MM-DD
}
