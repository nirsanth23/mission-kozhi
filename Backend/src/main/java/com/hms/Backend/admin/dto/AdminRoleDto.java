package com.hms.Backend.admin.dto;

import lombok.Data;

import java.util.Map;

@Data
public class AdminRoleDto {

    private Long id;
    private String name;
    private String description;
    private Integer usersAssigned;
    private String status;
    private Map<String, Map<String, Boolean>> permissions;

    public AdminRoleDto() {
    }
















}
