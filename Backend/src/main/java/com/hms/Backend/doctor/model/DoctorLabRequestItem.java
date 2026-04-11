package com.hms.Backend.doctor.model;

import com.hms.Backend.doctor.model.enums.LabRequestItemStatus;
import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDateTime;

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

    @Column(name = "test_id", nullable = false)
    private Long testId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 40)
    private LabRequestItemStatus status;

    @Column(nullable = false)
    private Boolean emergency = false;

    @Column(name = "requested_before")
    private String requestedBefore;

    @Column(name = "specification")
    private String specification;

    @Column(name = "assigned_to", length = 60)
    private String assignedTo;

    @Column(name = "started_at")
    private LocalDateTime startedAt;

    @Column(name = "completed_at")
    private LocalDateTime completedAt;

    @Column(length = 2000)
    private String resultValue;

    @Column(length = 40)
    private String resultType;

    @Column(unique = true, length = 120)
    private String barcode;

    @Column(length = 40)
    private String sampleStatus; 
}
