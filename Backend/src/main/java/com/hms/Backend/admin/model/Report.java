package com.hms.Backend.admin.model;

import jakarta.persistence.*;

@Entity
@Table(name = "reports")
public class Report {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "patient_name", nullable = false)
    private String patientName;

    @Column(name = "patient_id", nullable = false)
    private String patientId;

    @Column(name = "phone_number", nullable = false)
    private String phoneNumber;

    @Column(name = "report_type", nullable = false)
    private String reportType;

    @Column(nullable = false)
    private String status = "Available";

    // Constructors
    public Report() {}

    public Report(String patientName, String patientId, String phoneNumber, String reportType, String status) {
        this.patientName = patientName;
        this.patientId = patientId;
        this.phoneNumber = phoneNumber;
        this.reportType = reportType;
        this.status = status;
    }

    // Getters and Setters
    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getPatientName() { return patientName; }
    public void setPatientName(String patientName) { this.patientName = patientName; }

    public String getPatientId() { return patientId; }
    public void setPatientId(String patientId) { this.patientId = patientId; }

    public String getPhoneNumber() { return phoneNumber; }
    public void setPhoneNumber(String phoneNumber) { this.phoneNumber = phoneNumber; }

    public String getReportType() { return reportType; }
    public void setReportType(String reportType) { this.reportType = reportType; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
}
