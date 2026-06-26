package com.hms.Backend.admin.model;

import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;
import java.time.LocalDateTime;
import jakarta.persistence.*;

@Entity
@Table(name = "disposal_records")
@Getter
@Setter
@NoArgsConstructor
public class DisposalRecord {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "record_type", nullable = false)
    private String recordType; // "MEDICINE", "STOCK_BATCH", "ASSET", "PRESCRIPTION"

    @Column(name = "original_id", nullable = false)
    private Long originalId;

    @Column(name = "reference_code")
    private String referenceCode; // SKU, Vendor Batch ID, or Transaction ID

    @Column(name = "item_name", nullable = false)
    private String itemName;

    @Column(nullable = false)
    private String reason;

    @Column(columnDefinition = "TEXT")
    private String details; // text summary or json of properties of the deleted record

    @Column(name = "disposed_at", nullable = false)
    private LocalDateTime disposedAt;

    @Column(name = "disposed_by")
    private String disposedBy;
}
