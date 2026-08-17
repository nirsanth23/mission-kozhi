package com.hms.Backend.nurse.exception;

import org.springframework.http.HttpStatus;

public class NurseDutyException extends RuntimeException {
    private final HttpStatus status;
    private final String code;

    public NurseDutyException(HttpStatus status, String code) {
        super(code);
        this.status = status;
        this.code = code;
    }

    public HttpStatus getStatus() {
        return status;
    }

    public String getCode() {
        return code;
    }
}
