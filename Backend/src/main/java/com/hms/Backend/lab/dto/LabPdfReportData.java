package com.hms.Backend.lab.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LabPdfReportData {
    private String patientCode;
    private String patientName;
    private String doctorCode;
    private String doctorName;
    private String testCode;
    private String testName;
    private String labCategory;
    private String barcode;
    private String sampleType;
    private String resultType;
    private String patientAge;
    private String patientGender;
    private String technicianName;
    private Long requestItemId;
    private LocalDateTime generatedAt;
    private String fileUrl;

    // Type-specific data
    private List<ResultRowData> resultRows;
    private String positiveNegativeResult;
    private Double ctValue;
    private String valueText;
    private String sensitivityData; // JSON
    private String structuredFindings; // JSON
    private String diagnosisSummary;
    private String organism;
    private String colonyCount;
    private String interpretation;

    // Technician's overall comment for the report
    private String overallComments;

    // Dual-signature and validation fields
    private String validatorName;                   // name of the tech who validated
    private String validatorSignatureImagePath;     // file path to validator's signature image
    private String technicianSignatureImagePath;    // file path to submitter's signature image
    private LocalDateTime validatedAt;
    private LocalDateTime submittedAt;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ResultRowData {
        private String parameterName;
        private String value;
        private String unit;
        private String refRange;
        private String flag; // NORMAL, HIGH, LOW
        private String comment; // Per-parameter technician comment
    }
}
