package com.hms.Backend.admin.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import com.fasterxml.jackson.annotation.JsonIgnore;

@Entity
@Table(name = "admin_inventory_medicine_stock", schema = "public")
@Getter
@Setter
@NoArgsConstructor
public class AdminInventoryMedicineStock {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "batch_id", length = 100)
    private String batchId;

    private Integer quantity;

    @Column(name = "manufacturing_date", length = 50)
    private String manufacturingDate;

    @Column(name = "expiry_date", length = 50)
    private String expiryDate;

    private Boolean deleted = false;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "admin_medicine_id")
    @JsonIgnore
    private AdminInventoryMedicine adminMedicine;
}
