package com.hms.Backend.lab.model;

import com.hms.Backend.doctor.model.DoctorLabRequestItem;
import com.hms.Backend.lab.model.enums.LabResultStatus;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Table(name = "lab_results")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class LabResult {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "item_id", nullable = false)
    private DoctorLabRequestItem requestItem;

    @Column(name = "value_number")
    private Double valueNumber;

    @Column(name = "unit")
    private String unit;

    @Column(name = "value_text", length = 2000)
    private String valueText;

    @Column(name = "file_url", length = 500)
    private String fileUrl;

    @Column(name = "result_data", columnDefinition = "TEXT")
    private String resultData;

    @Column(name = "reference_flags", columnDefinition = "TEXT")
    private String referenceFlags;

    @Column(name = "submitted_at", nullable = false)
    private LocalDateTime submittedAt;

    @Column(name = "submitted_by", nullable = false)
    private String submittedBy;

    @Column(name = "overall_comments", length = 2000)
    private String overallComments;

    @Enumerated(EnumType.STRING)
    @Column(name = "result_status", length = 30)
    @Builder.Default
    private LabResultStatus resultStatus = LabResultStatus.DRAFT;

    @Column(name = "validated_by", length = 120)
    private String validatedBy;

    @Column(name = "validated_at")
    private LocalDateTime validatedAt;

    @Column(name = "validation_notes", length = 2000)
    private String validationNotes;
}
