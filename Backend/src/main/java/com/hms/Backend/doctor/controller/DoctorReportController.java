package com.hms.Backend.doctor.controller;

import com.hms.Backend.admin.model.Report;
import com.hms.Backend.admin.repository.ReportRepository;
import com.hms.Backend.doctor.service.DoctorProfileService;
import com.hms.Backend.doctor.dto.DoctorProfileDto;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/doctor/reports")
public class DoctorReportController {

    @Autowired
    private ReportRepository reportRepository;

    @Autowired
    private DoctorProfileService doctorProfileService;

    @GetMapping
    public List<Report> getMyReports() {
        DoctorProfileDto profile = doctorProfileService.getCurrentDoctorProfile();
        if (profile == null) {
            return List.of();
        }
        
        // Search by both name and code as per user request
        // Since we store as "Name (Code)", searching by code is enough, 
        // but finding by containing should find any report including the doctor's name or code.
        return reportRepository.findByGeneratedByContaining(profile.getDoctorCode());
    }
}
