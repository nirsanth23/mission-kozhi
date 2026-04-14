package com.hms.Backend.pharmacist.model;

import jakarta.persistence.*;
import java.util.List;

@Entity
@Table(name = "medicine", schema = "public")
public class Medicine {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String name;

    @Column(name = "medicine_group")
    private String group;

    private String manufacturer;

    private String dosageForm;

    private String strength;

    private String price;

    private String lastUpdated;

    @Column(columnDefinition = "TEXT")
    private String howToUse;

    @Column(columnDefinition = "TEXT")
    private String sideEffects;

    // One medicine has many stock batches
    @OneToMany(mappedBy = "medicine", cascade = CascadeType.ALL, fetch = FetchType.LAZY)
    private List<MedicineStock> stockBatches;

    // --- Getters & Setters ---

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getGroup() { return group; }
    public void setGroup(String group) { this.group = group; }

    public String getManufacturer() { return manufacturer; }
    public void setManufacturer(String manufacturer) { this.manufacturer = manufacturer; }

    public String getDosageForm() { return dosageForm; }
    public void setDosageForm(String dosageForm) { this.dosageForm = dosageForm; }

    public String getStrength() { return strength; }
    public void setStrength(String strength) { this.strength = strength; }

    public String getPrice() { return price; }
    public void setPrice(String price) { this.price = price; }

    public String getLastUpdated() { return lastUpdated; }
    public void setLastUpdated(String lastUpdated) { this.lastUpdated = lastUpdated; }

    public String getHowToUse() { return howToUse; }
    public void setHowToUse(String howToUse) { this.howToUse = howToUse; }

    public String getSideEffects() { return sideEffects; }
    public void setSideEffects(String sideEffects) { this.sideEffects = sideEffects; }

    public List<MedicineStock> getStockBatches() { return stockBatches; }
    public void setStockBatches(List<MedicineStock> stockBatches) { this.stockBatches = stockBatches; }
}