package com.hms.Backend.pharmacist.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

@Entity
@Table(name = "pharmacy_supply_requests")
@Getter
@Setter
@NoArgsConstructor
public class PharmacySupplyRequest {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "request_id", unique = true, nullable = false)
    private String requestId; // e.g. PR-3136

    @Column(name = "medicine_id", nullable = false)
    private Long medicineId;

    @Column(name = "medicine_name", nullable = false)
    private String medicineName;

    @Column(name = "medicine_sku")
    private String medicineSku;

    @Column(name = "medicine_group")
    private String medicineGroup;

    @Column(name = "requested_quantity", nullable = false)
    private Integer requestedQuantity;

    @Column(name = "approved_quantity")
    private Integer approvedQuantity;

    @Column(name = "estimated_unit_cost")
    private Double estimatedUnitCost;

    @Column(name = "total_value")
    private Double totalValue;

    @Column(nullable = false)
    private String priority; // ROUTINE, HIGH, EMERGENCY

    @Column(nullable = false)
    private String status; // PENDING, APPROVED, REJECTED, CANCELLED

    @Column(name = "requester_id")
    private String requesterId;

    @Column(name = "requester_name")
    private String requesterName;

    @Column(columnDefinition = "TEXT")
    private String notes;

    @Column(name = "vendor_name")
    private String vendorName;

    @Column(name = "admin_remarks", columnDefinition = "TEXT")
    private String adminRemarks;

    @Column(name = "processed_by")
    private String processedBy;

    @Column(name = "requested_at", nullable = false, updatable = false)
    private LocalDateTime requestedAt;

    @Column(name = "processed_at")
    private LocalDateTime processedAt;

    @PrePersist
    protected void onCreate() {
        if (this.requestedAt == null) {
            this.requestedAt = LocalDateTime.now();
        }
        if (this.status == null || this.status.trim().isEmpty()) {
            this.status = "PENDING";
        }
        if (this.priority == null || this.priority.trim().isEmpty()) {
            this.priority = "ROUTINE";
        }
        if (this.requestId == null || this.requestId.trim().isEmpty()) {
            this.requestId = "TEMP-" + System.nanoTime();
        }
    }
}
