package com.hms.Backend.doctor.controller;

import java.util.List;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.hms.Backend.doctor.dto.DoctorLabRequestCreateRequestDto;
import com.hms.Backend.doctor.dto.DoctorLabRequestDto;
import com.hms.Backend.doctor.dto.DoctorLabTestDto;
import com.hms.Backend.doctor.service.DoctorLabRequestService;

@RestController
@RequestMapping("/api/doctor/lab-requests")
@CrossOrigin(originPatterns = "http://localhost:*")
@ConditionalOnProperty(name = "doctor.api.enabled", havingValue = "true", matchIfMissing = true)
public class DoctorLabRequestController {

    private final DoctorLabRequestService doctorLabRequestService;

    public DoctorLabRequestController(DoctorLabRequestService doctorLabRequestService) {
        this.doctorLabRequestService = doctorLabRequestService;
    }

    @GetMapping("/tests")
    public List<DoctorLabTestDto> getLabTests(@RequestParam(required = false) String query) {
        return doctorLabRequestService.getLabTests(query);
    }

    @PostMapping
    public DoctorLabRequestDto createLabRequest(@RequestBody DoctorLabRequestCreateRequestDto payload) {
        return doctorLabRequestService.createLabRequest(payload);
    }
}
