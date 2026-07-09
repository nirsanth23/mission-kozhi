package com.hms.Backend.admin.model;

import lombok.Getter;
import lombok.Setter;

import jakarta.persistence.*;

@Entity
@Table(name = "wards")
@Getter
@Setter
public class Ward {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "name", nullable = false, unique = true, length = 100)
    private String name;

    @Column(name = "category", nullable = false, length = 100)
    private String category;

    @Column(name = "floor", length = 20)
    private String floor;

    @Column(name = "capacity")
    private Integer capacity = 0;

    @Column(name = "description", length = 500)
    private String description;

    @Column(name = "department_id")
    private Long departmentId;

    @Column(name = "department_name", length = 150)
    private String departmentName;

    @Column(name = "department_code", length = 50)
    private String departmentCode;

    @Column(name = "ward_code", unique = true, length = 100)
    private String wardCode;

    @Column(name = "status", length = 20)
    private String status = "Active";

    @Column(name = "clinical_area_type", length = 50)
    private String clinicalAreaType = "INPATIENT_WARD";

    public Ward() {}

    public Ward(String name, String category, String floor, int capacity, String description) {
        this.name = name;
        this.category = category;
        this.floor = floor;
        this.capacity = capacity;
        this.description = description;
    }












}
