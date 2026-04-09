package com.hms.Backend.doctor.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "doctor_prescription_items")
public class DoctorPrescriptionItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "prescription_id", nullable = false)
    private DoctorPrescription prescription;

    @Column(nullable = false, length = 40)
    private String medicineCode;

    @Column(nullable = false, length = 180)
    private String medicineName;

    @Column(nullable = false, length = 80)
    private String quantity;

    @Column(nullable = false, length = 40)
    private String mealTime;

    @Column(nullable = false, length = 20)
    private String morningDose;

    @Column(nullable = false, length = 20)
    private String afternoonDose;

    @Column(nullable = false, length = 20)
    private String nightDose;

    public DoctorPrescriptionItem() {
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public DoctorPrescription getPrescription() {
        return prescription;
    }

    public void setPrescription(DoctorPrescription prescription) {
        this.prescription = prescription;
    }

    public String getMedicineCode() {
        return medicineCode;
    }

    public void setMedicineCode(String medicineCode) {
        this.medicineCode = medicineCode;
    }

    public String getMedicineName() {
        return medicineName;
    }

    public void setMedicineName(String medicineName) {
        this.medicineName = medicineName;
    }

    public String getQuantity() {
        return quantity;
    }

    public void setQuantity(String quantity) {
        this.quantity = quantity;
    }

    public String getMealTime() {
        return mealTime;
    }

    public void setMealTime(String mealTime) {
        this.mealTime = mealTime;
    }

    public String getMorningDose() {
        return morningDose;
    }

    public void setMorningDose(String morningDose) {
        this.morningDose = morningDose;
    }

    public String getAfternoonDose() {
        return afternoonDose;
    }

    public void setAfternoonDose(String afternoonDose) {
        this.afternoonDose = afternoonDose;
    }

    public String getNightDose() {
        return nightDose;
    }

    public void setNightDose(String nightDose) {
        this.nightDose = nightDose;
    }
}
