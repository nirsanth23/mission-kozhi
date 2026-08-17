package com.hms.Backend.nurse.exception;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ControllerAdvice;
import org.springframework.web.bind.annotation.ExceptionHandler;

import java.util.Map;

@ControllerAdvice(basePackages = "com.hms.Backend.nurse.controller")
public class NurseExceptionHandler {

    @ExceptionHandler(NurseDutyException.class)
    public ResponseEntity<Map<String, String>> handleNurseDutyException(NurseDutyException ex) {
        return ResponseEntity.status(ex.getStatus()).body(Map.of("code", ex.getCode()));
    }
}
