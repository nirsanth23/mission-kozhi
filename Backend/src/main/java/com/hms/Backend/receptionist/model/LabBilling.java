package com.hms.Backend.receptionist.model;

import lombok.Getter;
import lombok.Setter;
import jakarta.persistence.*;

@Entity
@Table(name = "receptionist_lab_billings")
@Getter
@Setter
public class LabBilling {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    public LabBilling() {}
}
