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

    @Autowired
    private LabServicesService labServicesService;

    @GetMapping("/outpatients")
    public List<LabServicesResponseDTO> getOutpatientServices() {
        return labServicesService.getOutpatientExtraServices();
    }

    @PostMapping("/update")
    public void updatePayment(@RequestBody UpdatePaymentRequest request) {
        labServicesService.updatePayment(request);
    }
}
