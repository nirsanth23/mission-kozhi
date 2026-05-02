package com.hms.Backend.receptionist.service;

import com.hms.Backend.lab.model.LabTestBilling;
import com.hms.Backend.lab.repository.LabTestBillingRepository;
import com.hms.Backend.nurse.model.NurseExtraService;
import com.hms.Backend.receptionist.dto.LabServicesResponseDTO;
import com.hms.Backend.receptionist.dto.UpdatePaymentRequest;
import com.hms.Backend.receptionist.repository.LabServicesRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class LabServicesService {

    @Autowired
    private LabServicesRepository labServicesRepository;

    @Autowired
    private LabTestBillingRepository labTestBillingRepository;

    public List<LabServicesResponseDTO> getOutpatientExtraServices() {
        List<NurseExtraService> nurseServices = labServicesRepository.findByPatientTypeOrderByCreatedAtDesc("OUTPATIENT");
        List<LabTestBilling> labServices = labTestBillingRepository.findAll();

        List<LabServicesResponseDTO> combinedList = new ArrayList<>();

        // Map Nurse Services
        combinedList.addAll(nurseServices.stream().map(ns -> LabServicesResponseDTO.builder()
                .id(ns.getId())
                .patientId(ns.getPatientId())
                .patientName(ns.getPatientName())
                .serviceType(ns.getServiceType())
                .serviceDate(ns.getServiceDate())
                .totalPrice(ns.getTotalPrice())
                .status(ns.getStatus())
                .staffName(ns.getNurseName())
                .type("NURSE")
                .details(ns.getDetails())
                .quantity(ns.getQuantity())
                .paidDate(ns.getPaidDate())
                .build()).collect(Collectors.toList()));

        // Map Lab Services
        combinedList.addAll(labServices.stream().map(ls -> LabServicesResponseDTO.builder()
                .id(ls.getId())
                .patientId(ls.getPatientCode())
                .patientName(ls.getPatientName())
                .serviceType(ls.getTestName())
                .serviceDate(ls.getBillingDate())
                .totalPrice(ls.getAmount())
                .status(ls.getStatus() != null ? ls.getStatus() : "PENDING")
                .staffName(ls.getTechnicianName())
                .type("LAB")
                .doctorName(ls.getDoctorName())
                .labCategory(ls.getLabCategory())
                .paidDate(ls.getPaidDate())
                .build()).collect(Collectors.toList()));

        // Sort by date descending
        return combinedList.stream()
                .sorted(Comparator.comparing(LabServicesResponseDTO::getServiceDate).reversed())
                .collect(Collectors.toList());
    }

    public void updatePayment(UpdatePaymentRequest request) {
        String todayStr = java.time.LocalDate.now().toString();
        if ("NURSE".equals(request.getType())) {
            NurseExtraService nurseService = labServicesRepository.findById(request.getId())
                    .orElseThrow(() -> new RuntimeException("Nurse Service not found"));
            nurseService.setStatus(request.getStatus());
            nurseService.setTotalPrice(request.getAmount());
            if ("Paid".equalsIgnoreCase(request.getStatus())) {
                nurseService.setPaidDate(todayStr);
            } else {
                nurseService.setPaidDate(null);
            }
            labServicesRepository.save(nurseService);
        } else if ("LAB".equals(request.getType())) {
            LabTestBilling labService = labTestBillingRepository.findById(request.getId())
                    .orElseThrow(() -> new RuntimeException("Lab Test Billing not found"));
            labService.setStatus(request.getStatus());
            labService.setAmount(request.getAmount());
            if ("Paid".equalsIgnoreCase(request.getStatus())) {
                labService.setPaidDate(todayStr);
            } else {
                labService.setPaidDate(null);
            }
            labTestBillingRepository.save(labService);
        }
    }
}
