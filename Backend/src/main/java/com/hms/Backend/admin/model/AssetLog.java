package com.hms.Backend.admin.model;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;
import java.time.LocalDateTime;

@Entity
@Table(name = "admin_asset_logs")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class AssetLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "log_id", length = 50)
    private String logId;

    @Column(name = "asset_id", length = 50)
    private String assetId;

    @Column(name = "asset_name", length = 150)
    private String assetName;

    @Column(name = "action_type", length = 50)
    private String actionType;

    @Column(columnDefinition = "TEXT", nullable = false)
    private String message;

    @Column(name = "performed_by", length = 100)
    private String performedBy;

    @Column(name = "time_display", length = 50)
    private String timeDisplay;

    @Column(nullable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    @PrePersist
    public void prePersist() {
        if (this.createdAt == null) {
            this.createdAt = LocalDateTime.now();
        }
        if (this.logId == null || this.logId.trim().isEmpty()) {
            this.logId = "LOG-" + (1000 + (int)(Math.random() * 9000)) + "-AST";
        }
    }
}
