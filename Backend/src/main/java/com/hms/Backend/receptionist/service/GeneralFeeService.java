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
            return repository.save(fee);
        }).orElseThrow(() -> new RuntimeException("GeneralFee not found with id: " + id));
    }

    public void deleteGeneralFeeByInvoiceId(String invoiceId) {
        repository.findByInvoiceId(invoiceId).ifPresent(fee -> repository.delete(fee));
    }

    @Transactional
    public void updateStatusByPatientAndDate(String patientId, String date, String status) {
        String cleanStatus = status.replace("\"", "");
        List<GeneralFee> fees = repository.findByPatientIdAndDate(patientId, date);
        for (GeneralFee fee : fees) {
            fee.setStatus(cleanStatus);
            repository.save(fee);
        }
    }
}
