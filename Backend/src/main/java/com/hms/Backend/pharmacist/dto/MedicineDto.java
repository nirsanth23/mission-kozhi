package com.hms.Backend.pharmacist.dto;

import java.util.List;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
public class MedicineDto {
    private Long id;
    private String name;
    private String group;
    private String manufacturer;
    private String dosageForm;
    private String strength;
    private String price;
    private String lastUpdated;
    private String howToUse;
    private String sideEffects;
    private Integer stock;
    private Integer expiredStock;
    private Integer activeStock;
    private List<MedicineStockDto> stockBatches;
}
