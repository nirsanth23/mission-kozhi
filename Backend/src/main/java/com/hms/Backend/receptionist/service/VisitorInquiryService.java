package com.hms.Backend.receptionist.service;

import com.hms.Backend.receptionist.model.VisitorInquiry;
import com.hms.Backend.receptionist.repository.VisitorInquiryRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class VisitorInquiryService {

    @Autowired
    private VisitorInquiryRepository repository;

    // Retrieve all visitor inquiries, newest first
    public List<VisitorInquiry> getAllInquiries() {
        return repository.findAllByOrderByCreatedAtDesc();
    }

    // Retrieve a single inquiry by ID
    public Optional<VisitorInquiry> getInquiryById(Long id) {
        return repository.findById(id);
    }

    public synchronized long getNextPassSequence() {
        List<VisitorInquiry> all = repository.findAll();
        long maxSeq = 0;
        for (VisitorInquiry v : all) {
            if (v.getPassNumber() != null && !v.getPassNumber().isBlank()) {
                String pass = v.getPassNumber().toUpperCase().replace("VP-", "").trim();
                try {
                    long seq = Long.parseLong(pass);
                    if (seq > maxSeq) {
                        maxSeq = seq;
                    }
                } catch (Exception e) {}
            }
        }
        return maxSeq + 1;
    }

    // Save a new visitor inquiry
    public synchronized VisitorInquiry saveInquiry(VisitorInquiry inquiry) {
        if (inquiry.getPassNumber() == null || inquiry.getPassNumber().isBlank()) {
            inquiry.setPassNumber("VP-" + getNextPassSequence());
        }
        return repository.save(inquiry);
    }

    // Update an existing visitor inquiry
    public VisitorInquiry updateInquiry(Long id, VisitorInquiry details) {
        return repository.findById(id).map(inquiry -> {
            inquiry.setVisitorFullName(details.getVisitorFullName());
            inquiry.setIdType(details.getIdType());
            inquiry.setIdNumber(details.getIdNumber());
            inquiry.setContactNumber(details.getContactNumber());
            inquiry.setPurposeOfVisit(details.getPurposeOfVisit());
            inquiry.setExpectedDuration(details.getExpectedDuration());
            inquiry.setPersonOrDepartmentToMeet(details.getPersonOrDepartmentToMeet());
            inquiry.setRemarks(details.getRemarks());
            inquiry.setScheduledTime(details.getScheduledTime());
            inquiry.setVisitorPassRequest(details.getVisitorPassRequest());
            inquiry.setStatus(details.getStatus());
            inquiry.setPassNumber(details.getPassNumber());
            inquiry.setWardNo(details.getWardNo());
            inquiry.setBedNo(details.getBedNo());
            return repository.save(inquiry);
        }).orElseThrow(() -> new RuntimeException("VisitorInquiry not found with id: " + id));
    }

    // Update status only
    public VisitorInquiry updateStatus(Long id, String status) {
        return repository.findById(id).map(inquiry -> {
            inquiry.setStatus(status);
            return repository.save(inquiry);
        }).orElseThrow(() -> new RuntimeException("VisitorInquiry not found with id: " + id));
    }

    // Get count of all inquiries (for dashboard)
    public long countAllInquiries() {
        return repository.count();
    }

    // Delete an inquiry
    public void deleteInquiry(Long id) {
        repository.deleteById(id);
    }
}
