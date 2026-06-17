package com.hms.Backend.receptionist.model;

import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;
import jakarta.persistence.*;
import org.hibernate.annotations.CreationTimestamp;
import java.time.LocalDateTime;

@Entity
@Table(name = "receptionist_inventory_items")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class InventoryItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false)
    private String lot;

    @Column(name = "expiry_date", nullable = false)
    private String expiryDate;

    @Column(nullable = false)
    private Integer quantity;

    @Column(nullable = false)
    private String category;

    @Column(name = "min_stock", nullable = false)
    private Integer minStock;

    @Column(nullable = false)
    private String status; // STABLE, NEAR EXPIRES, LOW STOCK, RESTOCK SOON

    @Entity
    @Table(name = "receptionist_requisitions")
    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    public static class Requisition {

        @Id
        @GeneratedValue(strategy = GenerationType.IDENTITY)
        private Long id;

        @Column(name = "item_id_string")
        private String itemIdString;

        @Column(name = "item_name", nullable = false)
        private String itemName;

        @Column(nullable = false)
        private String quantity;

        @Column(nullable = false)
        private String department;

        @Column(nullable = false)
        private String status; // PENDING, APPROVED, REJECTED

        @CreationTimestamp
        @Column(name = "created_at", updatable = false)
        private LocalDateTime createdAt;
    }

    @Entity
    @Table(name = "receptionist_stock_movements")
    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    public static class StockMovement {

        @Id
        @GeneratedValue(strategy = GenerationType.IDENTITY)
        private Long id;

        @Column(nullable = false)
        private String type; // Stock-In, Transfer, etc.

        @Column(name = "item_name", nullable = false)
        private String itemName;

        @Column(nullable = false)
        private String source;

        @Column(nullable = false)
        private String destination;

        @CreationTimestamp
        @Column(name = "created_at", updatable = false)
        private LocalDateTime createdAt;
    }
}
