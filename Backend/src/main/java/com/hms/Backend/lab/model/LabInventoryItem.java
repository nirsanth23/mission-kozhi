package com.hms.Backend.lab.model;

import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "lab_inventory_items")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LabInventoryItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "item_name", nullable = false, length = 180)
    private String itemName;

    @Column(name = "item_code", unique = true, nullable = false, length = 60)
    private String itemCode;

    @Column(name = "lab_category", nullable = false, length = 60)
    private String labCategory;

    @Column(nullable = false, length = 30)
    private String unit;

    @Column(name = "current_quantity", precision = 10, scale = 2)
    @Builder.Default
    private BigDecimal currentQuantity = BigDecimal.ZERO;

    @Column(name = "minimum_threshold", nullable = false, precision = 10, scale = 2)
    private BigDecimal minimumThreshold;

    @Column(name = "reorder_quantity", precision = 10, scale = 2)
    private BigDecimal reorderQuantity;

    @Column(name = "expiry_date")
    private LocalDate expiryDate;

    @Column(name = "supplier_name", length = 180)
    private String supplierName;

    @Column(name = "batch_number", length = 80)
    private String batchNumber;

    @Column(name = "unit_cost", precision = 10, scale = 2)
    private BigDecimal unitCost;

    @Column(length = 20)
    @Builder.Default
    private String status = "SUFFICIENT";

    @Column(length = 500)
    private String notes;

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @Column(name = "created_by", length = 60)
    private String createdBy;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        updatedAt = LocalDateTime.now();
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
}
