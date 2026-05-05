package com.hms.Backend.receptionist.service;

import com.hms.Backend.receptionist.model.GeneralFee;
import com.hms.Backend.receptionist.repository.GeneralFeeRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

@Service
public class GeneralFeeService {
    // This service manages general fees for consultations and department visits.

    @Autowired
    private GeneralFeeRepository repository;

    public List<GeneralFee> getAllGeneralFees() {
        return repository.findAll();
    }

    public Optional<GeneralFee> getGeneralFeeById(Long id) {
        return repository.findById(id);
    }

    public GeneralFee saveGeneralFee(GeneralFee fee) {
        return repository.save(fee);
    }

    // Update fee details. If status is "Paid", it automatically records today's date.
    public GeneralFee updateGeneralFee(Long id, GeneralFee feeDetails) {
        return repository.findById(id).map(fee -> {
            fee.setInvoiceId(feeDetails.getInvoiceId());
            fee.setPatientId(feeDetails.getPatientId());
            fee.setPatientName(feeDetails.getPatientName());
            fee.setDoctorName(feeDetails.getDoctorName());
            fee.setDepartment(feeDetails.getDepartment());
            fee.setDate(feeDetails.getDate());
            fee.setTotalAmount(feeDetails.getTotalAmount());
            fee.setStatus(feeDetails.getStatus());
            // Track when payment was collected
            if ("Paid".equalsIgnoreCase(feeDetails.getStatus())) {
                fee.setPaidDate(java.time.LocalDate.now().toString());
            } else {
                fee.setPaidDate(null);
            }
            return repository.save(fee);
        }).orElseThrow(() -> new RuntimeException("GeneralFee not found with id: " + id));
    }

    public void deleteGeneralFeeByInvoiceId(String invoiceId) {
        repository.findByInvoiceId(invoiceId).ifPresent(fee -> repository.delete(fee));
    }

    // Find all fees for a patient on a certain date and update their payment status.
    @Transactional
    public void updateStatusByPatientAndDate(String patientId, String date, String status) {
        String cleanStatus = status.replace("\"", "");
        List<GeneralFee> fees = repository.findByPatientIdAndDate(patientId, date);
        for (GeneralFee fee : fees) {
            fee.setStatus(cleanStatus);
            if ("Paid".equalsIgnoreCase(cleanStatus)) {
                fee.setPaidDate(java.time.LocalDate.now().toString());
            } else {
                fee.setPaidDate(null);
            }
            repository.save(fee);
        }
    }

    // Delete all fees associated with a specific patient and date.
    @Transactional
    public void deleteByPatientIdAndDate(String patientId, String date) {
        List<GeneralFee> fees = repository.findByPatientIdAndDate(patientId, date);
        repository.deleteAll(fees);
    }
}
