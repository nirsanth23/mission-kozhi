package com.hms.Backend.admin.model;

import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import com.fasterxml.jackson.annotation.JsonIgnore;
import com.hms.Backend.lab.model.enums.LabCategory;
import com.hms.Backend.lab.model.enums.ResultType;
import com.hms.Backend.lab.model.enums.SampleType;
import jakarta.persistence.*;

/**
 * This class represents a single lab test or service item and its price.
 * It belongs to a specific section (like 'Hematology').
 */
@Entity
@Table(name = "admin_service_lab_pricing")
@Getter
@Setter
public class AdminServiceLabPricing {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "section_id", nullable = false)
    @JsonIgnore
    private AdminServiceLabNursePricingSection section;

    @Column(name = "test_code", length = 50)
    private String testCode;

    @Column(name = "item_name", nullable = false, length = 180)
    private String itemName;

    @Column(name = "charge", nullable = false, precision = 12, scale = 2)
    private BigDecimal charge;

    @Column(name = "status", nullable = false, length = 20)
    private String status;

    @Enumerated(EnumType.STRING)
    @Column(name = "lab_category")
    private LabCategory labCategory;

    @Enumerated(EnumType.STRING)
    @Column(name = "sample_type")
    private SampleType sampleType;

    @Enumerated(EnumType.STRING)
    @Column(name = "result_type")
    private ResultType resultType;

    @Column(name = "parameter_schema", columnDefinition = "TEXT")
    private String parameterSchema;

    @Column(name = "display_order", nullable = false)
    private Integer displayOrder;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @PrePersist
    @PreUpdate
    private void beforeSave() {
        this.updatedAt = LocalDateTime.now();
        if (this.displayOrder == null) {
            this.displayOrder = 0;
        }
        if (this.status == null) {
            this.status = "Active";
        }
    }





























}
