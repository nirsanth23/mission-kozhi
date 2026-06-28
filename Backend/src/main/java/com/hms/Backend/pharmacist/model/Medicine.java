package com.hms.Backend.pharmacist.model;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "medicine", schema = "public")
@Getter
@Setter
@NoArgsConstructor
public class Medicine {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(unique = true)
    private String sku;

    private String name;

    @Column(name = "medicine_group")
    private String group;

    private String manufacturer;

    private String dosageForm;

    private String strength;

    @Column(precision = 10, scale = 2)
    private BigDecimal price;

    @Column(precision = 10, scale = 2)
    private BigDecimal contractPrice;

    private LocalDateTime lastUpdated;

    private Boolean refrigerated = false;
    private Boolean controlled = false;
    private Boolean flammable = false;
    private Boolean deleted = false;

    @Column(columnDefinition = "TEXT")
    private String howToUse;

    @Column(columnDefinition = "TEXT")
    private String sideEffects;

    @OneToMany(mappedBy = "medicine", cascade = CascadeType.ALL, fetch = FetchType.LAZY)
    private List<MedicineStock> stockBatches;
}