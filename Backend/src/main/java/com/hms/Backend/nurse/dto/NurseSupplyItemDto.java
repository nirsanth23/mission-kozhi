package com.hms.Backend.nurse.dto;

import lombok.Data;

@Data
public class NurseSupplyItemDto {
    private Long id;
    private String name;
    private String category;
    private Integer availableStock;
    private String unit;
    private Boolean lowStock;
}
