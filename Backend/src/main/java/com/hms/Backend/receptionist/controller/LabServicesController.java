package com.hms.Backend.receptionist.controller;

import com.hms.Backend.nurse.model.NurseExtraService;
import com.hms.Backend.receptionist.service.LabServicesService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/receptionist/payments/lab-services")
@CrossOrigin(origins = "*")
public class LabServicesController {

    @Autowired
    private LabServicesService labServicesService;

    @GetMapping("/outpatients")
    public List<NurseExtraService> getOutpatientServices() {
        return labServicesService.getOutpatientExtraServices();
    }
}
