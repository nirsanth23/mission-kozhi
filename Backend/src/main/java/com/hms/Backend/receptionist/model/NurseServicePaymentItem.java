package com.hms.Backend.receptionist.model;

import lombok.Getter;
import lombok.Setter;
import jakarta.persistence.*;

@Entity
@Table(name = "receptionist_nurse_service_payment_items")
@Getter
@Setter
public class NurseServicePaymentItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "service_name", nullable = false)
    private String serviceName;

    @Column(name = "quantity")
    private Integer quantity = 1;

    @Column(name = "unit_price")
    private Double unitPrice = 0.0;

    @Column(nullable = false)
    private Double amount;

    @Column(name = "notes")
    private String notes;

    public NurseServicePaymentItem() {}

    public NurseServicePaymentItem(String serviceName, Integer quantity, Double unitPrice, Double amount, String notes) {
        this.serviceName = serviceName;
        this.quantity = quantity;
        this.unitPrice = unitPrice;
        this.amount = amount;
        this.notes = notes;
    }
}
