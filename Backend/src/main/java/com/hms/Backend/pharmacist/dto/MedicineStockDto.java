package com.hms.Backend.pharmacist.dto;

import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
public class MedicineStockDto {
    private Long id;
    private String vendorBatchId;
    private Integer quantity;
    private String manufacturingDate;
    private String expiryDate;
    private Boolean expired;
}
