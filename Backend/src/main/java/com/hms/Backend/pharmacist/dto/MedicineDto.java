package com.hms.Backend.pharmacist.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
public class MedicineDto {
    private Long id;
    private String sku;
    private String name;
    private String group;
    private String manufacturer;
    private String dosageForm;
    private String strength;
    private BigDecimal price;
    private BigDecimal contractPrice;
    private String manufacturingDate;
    private LocalDateTime lastUpdated;
    private Boolean refrigerated = false;
    private Boolean controlled = false;
    private Boolean flammable = false;
    private String howToUse;
    private String sideEffects;
    private Integer stock;
    private String vendorBatchId;
    private String expiryDate;
    private Integer expiredStock;
    private Integer activeStock;
    private List<MedicineStockDto> stockBatches;
}

