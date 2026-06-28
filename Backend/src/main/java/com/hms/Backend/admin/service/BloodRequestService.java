package com.hms.Backend.admin.service;

import java.time.LocalDateTime;
import java.util.List;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import static org.springframework.http.HttpStatus.NOT_FOUND;

import com.hms.Backend.admin.model.BloodRequest;
import com.hms.Backend.admin.repository.BloodRequestRepository;

@Service
public class BloodRequestService {

    private final BloodRequestRepository repository;

    public BloodRequestService(BloodRequestRepository repository) {
        this.repository = repository;
    }

    @Transactional
    public List<BloodRequest> getAllRequests() {
        return repository.findAll(Sort.by(Sort.Direction.DESC, "createdAt"));
    }

    @Transactional
    public BloodRequest createRequest(BloodRequest payload) {
        BloodRequest request = new BloodRequest();
        
        if (payload.getRequestId() == null || payload.getRequestId().trim().isEmpty()) {
            // Generate a request ID
            request.setRequestId("TRX-" + (10000 + (int)(Math.random() * 90000)));
        } else {
            request.setRequestId(payload.getRequestId().trim());
        }

        request.setPatientName(payload.getPatientName());
        request.setPatientId(payload.getPatientId());
        request.setBloodGroup(payload.getBloodGroup());
        request.setQuantity(payload.getQuantity() != null ? payload.getQuantity() : 1);
        request.setUrgency(payload.getUrgency() != null ? payload.getUrgency() : "Urgent");
        request.setStatus(payload.getStatus() != null ? payload.getStatus() : "Pending");

        return repository.save(request);
    }

    @Transactional
    public BloodRequest updateRequestStatus(Long id, String status, String rejectionReason) {
        BloodRequest request = repository.findById(id)
            .orElseThrow(() -> new ResponseStatusException(NOT_FOUND, "Blood request not found"));
        request.setStatus(status);
        if (rejectionReason != null) {
            request.setRejectionReason(rejectionReason);
        }
        return repository.save(request);
    }

    @Transactional
    public void deleteRequest(Long id) {
        BloodRequest request = repository.findById(id)
            .orElseThrow(() -> new ResponseStatusException(NOT_FOUND, "Blood request not found"));
        repository.delete(request);
    }
}
