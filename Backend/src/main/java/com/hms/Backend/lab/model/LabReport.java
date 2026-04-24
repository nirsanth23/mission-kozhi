package com.hms.Backend.lab.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Table(name = "lab_reports")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LabReport {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "request_id", nullable = false)
    private Long requestId;

    @Column(name = "patient_code", nullable = false)
    private String patientCode;

    @Column(name = "doctor_code", nullable = false)
    private String doctorCode;

    @Column(name = "generated_at", nullable = false)
    private LocalDateTime generatedAt;

    @Column(name = "report_summary", length = 500)
    private String reportSummary;

    @Column(name = "full_report_data", columnDefinition = "TEXT")
    private String fullReportData;

    @Column(nullable = false)
    private String status; // e.g., GENERATED
}
