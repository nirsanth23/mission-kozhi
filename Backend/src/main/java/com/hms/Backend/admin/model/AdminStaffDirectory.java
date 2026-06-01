package com.hms.Backend.admin.model;

import lombok.Getter;
import lombok.Setter;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

@Entity
@Table(
    name = "admin_staff_directory",
    uniqueConstraints = @UniqueConstraint(
        name = "uk_admin_staff_directory_staff_type_staff_id",
        columnNames = {"staff_type", "staff_id"}
    )
)
@Getter
@Setter
public class AdminStaffDirectory {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "staff_type", nullable = false, length = 80)
    private String staffType;

    @Column(name = "staff_id", nullable = false, length = 50)
    private String staffId;








}
