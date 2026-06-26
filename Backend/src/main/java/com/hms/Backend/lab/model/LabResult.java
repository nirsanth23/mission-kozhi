package com.hms.Backend.lab.model;

import com.hms.Backend.doctor.model.DoctorLabRequestItem;
import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Table(name = "lab_results")
@Data
@NoArgsConstructor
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
}
