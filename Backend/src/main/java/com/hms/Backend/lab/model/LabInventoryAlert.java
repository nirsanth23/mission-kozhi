package com.hms.Backend.lab.model;

import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "lab_inventory_alerts")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LabInventoryAlert {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "item_id")
    private Long itemId;

    @Column(name = "item_name", length = 180)
    private String itemName;

    @Column(name = "lab_category", length = 60)
    private String labCategory;

    @Column(name = "alert_type", length = 30)
    private String alertType;

    @Column(name = "alert_message", length = 500)
    private String alertMessage;

    @Column(name = "current_quantity", precision = 10, scale = 2)
    private BigDecimal currentQuantity;

    @Column(name = "expiry_date")
    private LocalDate expiryDate;

    @Column(name = "is_acknowledged")
    @Builder.Default
    private boolean isAcknowledged = false;

    @Column(name = "acknowledged_by", length = 60)
    private String acknowledgedBy;

    @Column(name = "acknowledged_at")
    private LocalDateTime acknowledgedAt;

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
    }
}
