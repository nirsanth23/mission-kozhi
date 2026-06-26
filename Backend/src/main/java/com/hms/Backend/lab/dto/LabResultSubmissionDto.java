package com.hms.Backend.lab.dto;

import lombok.Data;

@Data
public class LabResultSubmissionDto {

    // ── NUMERIC (single-value tests: Hemoglobin, ESR, FBS, Platelet) ─────────
    private Double valueNumber;
    private String unit;
    private Double referenceRangeLow;
    private Double referenceRangeHigh;

    // ── MULTIPLE_NUMERIC (panels: CBC, LFT, Lipid Profile, Renal, Electrolytes) ──
    // JSON string of array:
    // [{ "parameter": "WBC", "value": 7.2, "unit": "x10³/µL",
    //    "refLow": 4.5, "refHigh": 11.0, "flag": "NORMAL" }]
    private String panelResultsJson;

    // ── POSITIVE_NEGATIVE (HIV, Dengue, Hepatitis B, COVID PCR) ──────────────
    // resultValue: "POSITIVE" / "NEGATIVE" / "BORDERLINE"
    private String resultValue;
    private Double ctValue;      // COVID PCR ct value
    private String comments;

    // ── SENSITIVITY_TABLE (Urine Culture, Blood Culture, Antibiotic Sensitivity) ──
    private String organism;
    private Integer colonyCount;
    private String sensitivityJson;      // [{ "antibiotic": "Ciprofloxacin", "result": "S" }]
    private String interpretation;

    // ── TEXT / TEXT_REPORT (Stool narrative, Pap Smear free text) ────────────
    private String valueText;

    // ── STRUCTURED_TEXT (Stool checklist, Pap Smear structured) ─────────────
    // Stool: { "ovaPresent": "POSITIVE", "occultBlood": "NEGATIVE", ... }
    // Pap:   { "bethesdaClass": "NILM", "adequacy": "SATISFACTORY", "comments": "..." }
    private String structuredFindingsJson;

    // ── FILE (Biopsy, Cancer Detection) ───────────────────────────────────────
    // File itself is sent as multipart — not in this DTO
    private String diagnosisSummary;

    // ── SHARED ─────────────────────────────────────────────────────────────────
    // Overall technician comment — shown at the bottom of the report
    private String overallComments;
}
