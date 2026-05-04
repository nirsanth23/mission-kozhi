package com.hms.Backend.admin.model;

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

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public AdminServiceLabNursePricingSection getSection() {
        return section;
    }

    public void setSection(AdminServiceLabNursePricingSection section) {
        this.section = section;
    }

    public String getTestCode() {
        return testCode;
    }

    public void setTestCode(String testCode) {
        this.testCode = testCode;
    }

    public String getItemName() {
        return itemName;
    }

    public void setItemName(String itemName) {
        this.itemName = itemName;
    }

    public BigDecimal getCharge() {
        return charge;
    }

    public void setCharge(BigDecimal charge) {
        this.charge = charge;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public LabCategory getLabCategory() {
        return labCategory;
    }

    public void setLabCategory(LabCategory labCategory) {
        this.labCategory = labCategory;
    }

    public SampleType getSampleType() {
        return sampleType;
    }

    public void setSampleType(SampleType sampleType) {
        this.sampleType = sampleType;
    }

    public ResultType getResultType() {
        return resultType;
    }

    public void setResultType(ResultType resultType) {
        this.resultType = resultType;
    }

    public Integer getDisplayOrder() {
        return displayOrder;
    }

    public void setDisplayOrder(Integer displayOrder) {
        this.displayOrder = displayOrder;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(LocalDateTime updatedAt) {
        this.updatedAt = updatedAt;
    }
}
