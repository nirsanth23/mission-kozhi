package com.hms.Backend.admin.model;

import jakarta.persistence.*;
import java.time.LocalDate;

@Entity
@Table(name = "reports")
public class Report {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "report_name", nullable = false, length = 100)
    private String reportName;
 
    @Column(name = "report_type", nullable = false, length = 50)
    private String reportType;
 
    @Column(name = "generated_date", nullable = false)
    private LocalDate generatedDate;
 
    @Column(name = "generated_by", nullable = false, length = 50)
    private String generatedBy;

    @Column(name = "report_summary", length = 1000)
    private String reportSummary;

    // Constructors
    public Report() {}

    public Report(String reportName, String reportType, LocalDate generatedDate, String generatedBy, String reportSummary) {
        this.reportName = reportName;
        this.reportType = reportType;
        this.generatedDate = generatedDate;
        this.generatedBy = generatedBy;
        this.reportSummary = reportSummary;
    }

    // Getters and Setters
    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getReportName() { return reportName; }
    public void setReportName(String reportName) { this.reportName = reportName; }

    public String getReportType() { return reportType; }
    public void setReportType(String reportType) { this.reportType = reportType; }

    public LocalDate getGeneratedDate() { return generatedDate; }
    public void setGeneratedDate(LocalDate generatedDate) { this.generatedDate = generatedDate; }

    public String getGeneratedBy() { return generatedBy; }
    public void setGeneratedBy(String generatedBy) { this.generatedBy = generatedBy; }

    public String getReportSummary() { return reportSummary; }
    public void setReportSummary(String reportSummary) { this.reportSummary = reportSummary; }
}
