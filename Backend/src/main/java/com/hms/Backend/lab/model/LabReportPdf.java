package com.hms.Backend.lab.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Table(name = "lab_report_pdfs")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LabReportPdf {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "request_item_id")
    private Long requestItemId;

    @Column(name = "request_id")
    private Long requestId;

    @Column(name = "patient_code", length = 60)
    private String patientCode;

    @Column(name = "patient_name", length = 180)
    private String patientName;

    @Column(name = "doctor_code", length = 60)
    private String doctorCode;

    @Column(name = "doctor_name", length = 180)
    private String doctorName;

    @Column(name = "test_code", length = 40)
    private String testCode;

    @Column(name = "test_name", length = 180)
    private String testName;

    @Column(name = "lab_category", length = 60)
    private String labCategory;

    @Column(name = "barcode", length = 120)
    private String barcode;

    @Column(name = "pdf_url", length = 500)
    private String pdfUrl;

    @Column(name = "generated_at")
    private LocalDateTime generatedAt;

    @Column(name = "generated_by", length = 60)
    private String generatedBy;

    @Column(name = "status", length = 20)
    @Builder.Default
    private String status = "GENERATED";
}
