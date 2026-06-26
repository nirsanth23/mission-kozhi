package com.hms.Backend.lab.dto;

import lombok.Builder;
import lombok.Data;
import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
public class LabTestHistoryDto {
    private Long itemId;
    private Long requestId;
    private String orderId;
    private String testName;
    private String testCode;
    private String resultStatus;
    private LocalDateTime submittedAt;
    private LocalDateTime orderedAt;
    private String technicianName;
    private String pdfUrl;

    // For NUMERIC — single value summary
    private Double valueNumber;
    private String unit;
    private Double referenceRangeLow;
    private Double referenceRangeHigh;
    private String flag;

    // For MULTIPLE_NUMERIC — key parameters list
    private List<HistoryParameterRow> parameters;

    // For POSITIVE_NEGATIVE
    private String resultValue;

    @Data
    @Builder
    public static class HistoryParameterRow {
        private String parameter;
        private String value;
        private String unit;
        private String flag;
    }
}
