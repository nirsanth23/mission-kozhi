package com.hms.Backend.lab.model;

import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "lab_test_reagent_config")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LabTestReagentConfig {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "test_code", nullable = false, length = 40)
    private String testCode;

    @Column(name = "test_name", length = 180)
    private String testName;

    @Column(name = "lab_category", length = 60)
    private String labCategory;

    @Column(name = "item_id")
    private Long itemId;

    @Column(name = "item_name", length = 180)
    private String itemName;

    @Column(name = "quantity_per_test", nullable = false, precision = 8, scale = 3)
    private BigDecimal quantityPerTest;

    @Column(length = 30)
    private String unit;

    @Column(name = "is_active")
    @Builder.Default
    private boolean isActive = true;

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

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
