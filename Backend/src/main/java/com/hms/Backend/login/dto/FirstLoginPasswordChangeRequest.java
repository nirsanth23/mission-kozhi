package com.hms.Backend.login.dto;

import lombok.Data;

@Data
public class FirstLoginPasswordChangeRequest {
    private String tempToken;
    private String newPassword;
    private boolean rememberDevice;
    private String deviceLabel;
}
