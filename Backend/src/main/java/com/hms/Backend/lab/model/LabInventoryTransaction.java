package com.hms.Backend.lab.model;

import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "lab_inventory_transactions")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LabInventoryTransaction {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "item_id")
    private Long itemId;

    @Column(name = "item_name", length = 180)
    private String itemName;

    @Column(name = "lab_category", length = 60)
    private String labCategory;

    @Column(name = "transaction_type", nullable = false, length = 30)
    private String transactionType;

    @Column(name = "quantity_changed", nullable = false, precision = 10, scale = 2)
    private BigDecimal quantityChanged;

    @Column(name = "quantity_before", precision = 10, scale = 2)
    private BigDecimal quantityBefore;

    @Column(name = "quantity_after", precision = 10, scale = 2)
    private BigDecimal quantityAfter;

    @Column(name = "test_code", length = 40)
    private String testCode;

    @Column(name = "request_item_id")
    private Long requestItemId;

    @Column(length = 500)
    private String reason;

    @Column(name = "performed_by", length = 60)
    private String performedBy;

    @Column(name = "performed_at")
    private LocalDateTime performedAt;

    @Column(name = "batch_number", length = 80)
    private String batchNumber;

    @PrePersist
    protected void onPerform() {
        performedAt = LocalDateTime.now();
    }
}
