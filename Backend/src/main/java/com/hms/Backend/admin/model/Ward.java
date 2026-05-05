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
    private int capacity = 0;

    @Column(name = "description", length = 500)
    private String description;

    public Ward() {}

    public Ward(String name, String category, String floor, int capacity, String description) {
        this.name = name;
        this.category = category;
        this.floor = floor;
        this.capacity = capacity;
        this.description = description;
    }












}
