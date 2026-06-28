package com.hms.Backend.admin.dto;

import lombok.Data;

@Data
public class AdminClaimDashboardDto {
    private Long pendingApprovalCount;
    private Long approvedCount;
    private Long rejectedCount;
    private Double totalReceivable;
}
