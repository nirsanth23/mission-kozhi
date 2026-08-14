package com.hms.Backend.admin.dto;

import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class OTAvailabilityDTO {
    private Long bedId;
    private Integer roomNumber;
    private String otRoom;
    private boolean available;
    private String physicalStatus;
    private String remarks;
}