package com.hms.Backend.nurse.service;

import com.hms.Backend.admin.model.AdminServiceNursePricing;
import com.hms.Backend.admin.repository.AdminServiceNursePricingRepository;
import com.hms.Backend.nurse.model.NurseExtraService;
import com.hms.Backend.nurse.repository.NurseExtraServiceRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.List;

@Service
public class NurseExtraServiceService {

    @Autowired
    private NurseExtraServiceRepository serviceRepository;

    @Autowired
    private AdminServiceNursePricingRepository pricingRepository;

    @Autowired
    private NurseInpatientBillingService billingService;

    public List<NurseExtraService> getServicesByPatientId(String patientId) {
        return serviceRepository.findByPatientIdOrderByCreatedAtDesc(patientId);
    }

    public List<NurseExtraService> getServicesByNurseId(String nurseId) {
        return serviceRepository.findByNurseIdOrderByCreatedAtDesc(nurseId);
    }

    public NurseExtraService saveService(NurseExtraService service) {
        // Auto-lookup price from admin pricing by service name
        if (service.getUnitPrice() == null || service.getUnitPrice().compareTo(BigDecimal.ZERO) == 0) {
            try {
                List<AdminServiceNursePricing> pricingList = pricingRepository.findAll();
                for (AdminServiceNursePricing pricing : pricingList) {
                    if (pricing.getItemName() != null &&
                        pricing.getItemName().equalsIgnoreCase(service.getServiceType()) &&
                        "Active".equals(pricing.getStatus())) {
                        service.setUnitPrice(pricing.getCharge());
                        break;
                    }
                }
            } catch (Exception e) {
                // If pricing lookup fails, use zero
            }
        }

        // Calculate total price
        int qty = service.getQuantity() != null ? service.getQuantity() : 1;
        BigDecimal unit = service.getUnitPrice() != null ? service.getUnitPrice() : BigDecimal.ZERO;
        service.setTotalPrice(unit.multiply(BigDecimal.valueOf(qty)));

        NurseExtraService saved = serviceRepository.save(service);

        // Recalculate billing ONLY if it's an inpatient
        if (saved.getPatientId() != null && (saved.getPatientType() == null || "INPATIENT".equalsIgnoreCase(saved.getPatientType()))) {
            billingService.recalculateInpatientBilling(saved.getPatientId());
        }

        return saved;
    }

    public void deleteService(Long id) {
        serviceRepository.findById(id).ifPresent(service -> {
            String patientId = service.getPatientId();
            String type = service.getPatientType();
            serviceRepository.deleteById(id);
            if (type == null || "INPATIENT".equalsIgnoreCase(type)) {
                billingService.recalculateInpatientBilling(patientId);
            }
        });
    }
}