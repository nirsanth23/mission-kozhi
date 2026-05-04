package com.hms.Backend.receptionist.controller;

import com.hms.Backend.receptionist.dto.LabServicesResponseDTO;
import com.hms.Backend.receptionist.dto.UpdatePaymentRequest;
import com.hms.Backend.receptionist.service.LabServicesService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/receptionist/payments/lab-services")
@CrossOrigin(origins = "*")
public class LabServicesController {
    // API for managing payments of lab tests and other extra services.

    @Autowired
    private LabServicesService labServicesService;

    @GetMapping("/outpatients")
    // Get all extra services (Nurse tasks + Lab tests) given to outpatients.
    public List<LabServicesResponseDTO> getOutpatientServices() {
        return labServicesService.getOutpatientExtraServices();
    }

    @PostMapping("/update")
    // Update if a lab test or nurse service has been paid for.
    public void updatePayment(@RequestBody UpdatePaymentRequest request) {
        labServicesService.updatePayment(request);
    }
}
