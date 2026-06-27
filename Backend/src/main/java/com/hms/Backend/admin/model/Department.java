package com.hms.Backend.admin.model;

import lombok.Getter;
import lombok.Setter;

import java.time.LocalDateTime;

import jakarta.persistence.CascadeType;
import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToMany;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;

@Entity
@Table(name = "departments")
@Getter
@Setter
public class Department {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(length = 50)
    private String code;

    @Column(nullable = false, length = 150)
    private String name;

    @Column(nullable = false, length = 100)
    private String type = "Clinical Department";

    @Column(length = 500)
    private String description;

    @Column(length = 100)
    private String building;

    @Column(length = 50)
    private String floor;

    @Column(length = 50)
    private String room;

    @Column(length = 150)
    private String hodName;

    @Column
    private Long headOfDepartmentId;

    @Column(length = 50)
    private String phone;

    @Column(length = 150)
    private String email;

    @Column(length = 50)
    private String emergencyContact;

    @ElementCollection
    @CollectionTable(name = "department_working_days", joinColumns = @JoinColumn(name = "department_id"))
    @Column(name = "day_of_week")
    private java.util.List<String> workingDays = new java.util.ArrayList<>();

    @Column(length = 20)
    private String openingTime;

    @Column(length = 20)
    private String closingTime;

    @Column
    private Boolean is24x7 = false;

    @OneToMany(mappedBy = "department", cascade = CascadeType.ALL, orphanRemoval = true)
    private java.util.List<DepartmentServiceEntity> services = new java.util.ArrayList<>();

    @OneToMany(mappedBy = "department", cascade = CascadeType.ALL, orphanRemoval = true)
    private java.util.List<DepartmentStaffEntity> staffAssignments = new java.util.ArrayList<>();

    @Column(nullable = false, length = 20)
    private String status = "Active";

    @Column
    private Integer totalStaff = 0;

    @Column
    private Integer totalDoctors = 0;

    @Column
    private Integer totalNurses = 0;

    @Column(nullable = false)
    private LocalDateTime updatedAt;

    public Department() {
    }

    public void addService(DepartmentServiceEntity service) {
        services.add(service);
        service.setDepartment(this);
    }

    public void removeService(DepartmentServiceEntity service) {
        services.remove(service);
        service.setDepartment(null);
    }

    public void addStaffAssignment(DepartmentStaffEntity staff) {
        staffAssignments.add(staff);
        staff.setDepartment(this);
    }

    public void removeStaffAssignment(DepartmentStaffEntity staff) {
        staffAssignments.remove(staff);
        staff.setDepartment(null);
    }

    @PrePersist
    @PreUpdate
    public void touchUpdatedAt() {
        this.updatedAt = LocalDateTime.now();
    }
}
