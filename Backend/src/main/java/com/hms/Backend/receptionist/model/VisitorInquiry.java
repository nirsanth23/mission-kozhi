package com.hms.Backend.receptionist.model;

import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDateTime;

@Entity
@Table(name = "visitor_inquiries")
@Data
public class VisitorInquiry {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "visitor_full_name", nullable = false)
    private String visitorFullName;

    @Column(name = "id_type", nullable = false)
    private String idType;

    @Column(name = "id_number", nullable = false)
    private String idNumber;

    @Column(name = "contact_number", nullable = false)
    private String contactNumber;

    @Column(name = "purpose_of_visit", nullable = false)
    private String purposeOfVisit;

    @Column(name = "expected_duration")
    private String expectedDuration;

    @Column(name = "person_or_department_to_meet", nullable = false)
    private String personOrDepartmentToMeet;

    @Column(name = "remarks", length = 250)
    private String remarks;

    @Column(name = "scheduled_time")
    private String scheduledTime;

    @Column(name = "visitor_pass_request", nullable = false)
    private Boolean visitorPassRequest;

    @Column(name = "pass_number")
    private String passNumber;

    @Column(name = "ward_no")
    private String wardNo;

    @Column(name = "bed_no")
    private String bedNo;

    @Column(name = "patient_id", length = 80)
    private String patientId;

    @Column(name = "patient_name", length = 150)
    private String patientName;

    @Column(name = "department_category", length = 150)
    private String departmentCategory;

    @Column(name = "status")
    private String status; // Pending, Approved, Rejected, Completed

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        updatedAt = LocalDateTime.now();
        if (status == null) status = "Pending";
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
}
