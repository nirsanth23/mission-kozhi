package com.hms.Backend.admin.dto;

import lombok.Data;
import java.util.Map;

@Data
public class UserProfileUpdateRequest {
    private String role;
    private String name;
    private String email;
    private String phone;
    private String phoneCode;
    private String profilePic;
    private String assignedLab;
    private String department;
    private String wardNumber;
    private String nurseType;
}
