package com.hms.Backend.pharmacist.dto;

import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
public class MedicineGroupDto {
    private Long id;
    private String groupName;
    private String description;
}
