package com.hms.Backend.admin.model;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "admin_inventory_medicines", schema = "public")
@Getter
@Setter
@NoArgsConstructor
public class AdminInventoryMedicine {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 60)
    private String sku;

    @Column(nullable = false, length = 150)
    private String name;

    @Column(name = "medicine_group", length = 100)
    private String group;

    @Column(length = 150)
    private String manufacturer;

    @Column(name = "dosage_form", length = 100)
    private String dosageForm;

    @Column(length = 100)
    private String strength;

    @Column(precision = 10, scale = 2)
    private BigDecimal price;

    @Column(name = "contract_price", precision = 10, scale = 2)
    private BigDecimal contractPrice;

    @Column(nullable = false)
    private Integer stock = 0;

    @Column(length = 50)
    private String unit = "Units";

    @Column(name = "batch_id", length = 100)
    private String batchId;

    @Column(name = "storage_location", length = 200)
    private String storageLocation;

    @Column(name = "expiration_date")
    private LocalDate expirationDate;

    @Column(name = "supplier", length = 150)
    private String supplier;

    private Boolean refrigerated = false;
    private Boolean controlled = false;
    private Boolean flammable = false;
    private Boolean deleted = false;

    @Column(columnDefinition = "TEXT")
    private String howToUse;

    @Column(columnDefinition = "TEXT")
    private String sideEffects;

    @jakarta.persistence.OneToMany(mappedBy = "adminMedicine", cascade = jakarta.persistence.CascadeType.ALL, fetch = jakarta.persistence.FetchType.LAZY)
    private java.util.List<AdminInventoryMedicineStock> stockBatches;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @PrePersist
    @PreUpdate
    public void touchUpdatedAt() {
        this.updatedAt = LocalDateTime.now();
    }
}
