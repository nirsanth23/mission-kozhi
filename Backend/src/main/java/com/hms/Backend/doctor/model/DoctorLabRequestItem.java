package com.hms.Backend.doctor.model;

import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.Data;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "doctor_lab_request_items")
@Data
@NoArgsConstructor
public class DoctorLabRequestItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "request_id", nullable = false)
    private DoctorLabRequest request;

    @Column(name = "test_code", nullable = false, length = 40)
    private String testCode;

    @Column(name = "test_name", nullable = false, length = 180)
    private String testName;

    @Column(name = "status", nullable = false, length = 50)
    private String status = "PENDING"; // PENDING, SENT_TO_LAB, IN_PROGRESS, SAMPLE_COLLECTED, PROCESSING, COMPLETED

    @Column(name = "emergency", nullable = false)
    private Boolean emergency = false;

    @Column(name = "requested_before", length = 80)
    private String requestedBefore;

    @Column(name = "specification", length = 500)
    private String specification;

    @Column(name = "assigned_to", length = 60)
    private String assignedTo;

    @Column(name = "started_at")
    private LocalDateTime startedAt;

    @Column(name = "completed_at")
    private LocalDateTime completedAt;

    @Column(name = "result_value", length = 2000)
    private String resultValue;

    @Column(name = "result_type", length = 40)
    private String resultType;

    @Column(name = "barcode", unique = true, length = 120)
    private String barcode;

    @Column(name = "sample_status", length = 40)
    private String sampleStatus; 
}
