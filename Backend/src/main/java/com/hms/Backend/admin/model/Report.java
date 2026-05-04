package com.hms.Backend.admin.model;

import lombok.Getter;
import lombok.Setter;

import jakarta.persistence.*;
import java.time.LocalDate;

@Entity
@Table(name = "reports")
@Getter
@Setter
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











}
