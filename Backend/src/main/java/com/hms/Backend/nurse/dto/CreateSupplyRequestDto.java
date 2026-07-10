package com.hms.Backend.nurse.dto;

import lombok.Data;

@Data
public class CreateSupplyRequestDto {
    private Long itemId;
    private Integer quantity;
    private String reason;
    private String priority; // ROUTINE / URGENT
}
