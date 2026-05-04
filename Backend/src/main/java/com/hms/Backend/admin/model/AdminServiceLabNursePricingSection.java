package com.hms.Backend.admin.model;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

import com.hms.Backend.admin.model.enums.PricingCategory;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

/**
 * This class represents a grouping/category for lab tests or services.
 * Examples: 'Hematology', 'Biochemistry', 'Radiology'.
 */
@Entity
@Table(
    name = "admin_service_lab_nurse_pricing_section",
    uniqueConstraints = @UniqueConstraint(name = "uk_admin_service_lab_nurse_pricing_section_key", columnNames = "section_key")
)
public class AdminServiceLabNursePricingSection {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "section_key", nullable = false, length = 80)
    private String sectionKey;

    @Column(name = "section_title", nullable = false, length = 120)
    private String sectionTitle;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @Enumerated(EnumType.STRING)
    @Column(name = "section_category", nullable = false, columnDefinition = "varchar(255) default 'LAB'")
    private PricingCategory category;

    @OneToMany(mappedBy = "section", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<AdminServiceNursePricing> items = new ArrayList<>();

    @PrePersist
    @PreUpdate
    private void touchTimestamp() {
        this.updatedAt = LocalDateTime.now();
        if (this.category == null) {
            // Default logic based on sectionKey if possible, or just default to LAB
            if ("nursing_services".equalsIgnoreCase(sectionKey) || "nursing-services".equalsIgnoreCase(sectionKey)) {
                this.category = PricingCategory.NURSE;
            } else {
                this.category = PricingCategory.LAB;
            }
        }
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getSectionKey() {
        return sectionKey;
    }

    public void setSectionKey(String sectionKey) {
        this.sectionKey = sectionKey;
    }

    public String getSectionTitle() {
        return sectionTitle;
    }

    public void setSectionTitle(String sectionTitle) {
        this.sectionTitle = sectionTitle;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(LocalDateTime updatedAt) {
        this.updatedAt = updatedAt;
    }

    public PricingCategory getCategory() {
        return category;
    }

    public void setCategory(PricingCategory category) {
        this.category = category;
    }

    public List<AdminServiceNursePricing> getItems() {
        return items;
    }

    public void setItems(List<AdminServiceNursePricing> items) {
        if (this.items == null) {
            this.items = new ArrayList<>();
        }
        this.items.clear();
        if (items != null) {
            this.items.addAll(items);
            for (AdminServiceNursePricing item : this.items) {
                item.setSection(this);
            }
        }
    }
}
