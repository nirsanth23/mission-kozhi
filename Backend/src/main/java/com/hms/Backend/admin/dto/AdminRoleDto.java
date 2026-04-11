package com.hms.Backend.admin.dto;

import java.util.Map;

public class AdminRoleDto {

    private Long id;
    private String name;
    private String description;
    private Integer usersAssigned;
    private String status;
    private Map<String, Map<String, Boolean>> permissions;

    public AdminRoleDto() {
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public Integer getUsersAssigned() {
        return usersAssigned;
    }

    public void setUsersAssigned(Integer usersAssigned) {
        this.usersAssigned = usersAssigned;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public Map<String, Map<String, Boolean>> getPermissions() {
        return permissions;
    }

    public void setPermissions(Map<String, Map<String, Boolean>> permissions) {
        this.permissions = permissions;
    }
}
