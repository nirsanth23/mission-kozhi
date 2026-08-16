package com.hms.Backend.nurse.model;

import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDateTime;

@Entity
@Table(name = "nurse_supply_requests")
@Data
public class NurseSupplyRequest {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "item_id", nullable = false, columnDefinition = "bigint default 0")
    private Long itemId;

    @Column(name = "item_name", nullable = false)
    private String itemName;

    @Column(name = "requested_quantity", nullable = false, columnDefinition = "integer default 0")
    private Integer requestedQuantity;

    @Column(columnDefinition = "TEXT default ''", nullable = false)
    private String reason;

    private String priority; // ROUTINE / URGENT

    @Column(name = "requester_nurse_id", nullable = true)
    private String requesterNurseId;

    @Column(name = "requester_name", nullable = true)
    private String requesterName;

    @Column(name = "requester_role", nullable = true)
    private String requesterRole;

    @Column(name = "ward_code")
    private String wardCode;

    @Column(name = "requested_at", updatable = false)
    private LocalDateTime requestedAt;

    @Column(nullable = false)
    private String status; // PENDING / APPROVED / ISSUED / REJECTED / CANCELLED

    @Column(name = "pharmacist_remarks", columnDefinition = "TEXT")
    private String pharmacistRemarks;

    @Column(name = "approved_quantity")
    private Integer approvedQuantity;

    @Column(name = "issued_quantity")
    private Integer issuedQuantity;

    @Column(name = "processed_by")
    private String processedBy;

    @Column(name = "processed_at")
    private LocalDateTime processedAt;

    @PrePersist
    protected void onCreate() {
        if (requestedAt == null) {
            requestedAt = LocalDateTime.now();
        }
    }
}
