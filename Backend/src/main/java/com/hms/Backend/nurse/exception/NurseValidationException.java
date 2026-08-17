package com.hms.Backend.nurse.exception;

public class NurseValidationException extends RuntimeException {
    private final String code;

    public NurseValidationException(String code, String message) {
        super(message);
        this.code = code;
    }

    public String getCode() {
        return code;
    }
}
