package com.hms.Backend.lab.dto;

import lombok.Data;
import java.math.BigDecimal;

@Data
public class UpdateReagentConfigRequest {
    private BigDecimal quantityPerTest;
    private Boolean isActive;
}
