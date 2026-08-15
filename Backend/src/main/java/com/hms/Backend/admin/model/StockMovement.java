package com.hms.Backend.admin.model;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import com.fasterxml.jackson.annotation.JsonFormat;
import java.time.LocalDateTime;

@Entity
@Table(name = "stock_movements")
@Data
@NoArgsConstructor
public class StockMovement {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "date_time", nullable = false)
    @JsonFormat(pattern = "yyyy-MM-dd HH:mm")
    private LocalDateTime dateTime;

    @Column(nullable = false)
    private String item;

    @Column(nullable = false)
    private String category;

    @Column(name = "batch_no")
    private String batchNo;

    @Column(nullable = false)
    private String type; // "IN", "OUT", or "XFER"

    @Column(nullable = false)
    private Integer qty;

    @Column(name = "source_target")
    private String sourceTarget;

    @Column(name = "username")
    private String user;

    @PrePersist
    protected void onCreate() {
        if (this.dateTime == null) {
            this.dateTime = LocalDateTime.now();
        }
    }
}
