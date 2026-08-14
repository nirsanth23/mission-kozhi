package com.hms.Backend.doctor.service;

import com.hms.Backend.doctor.model.DressingRequest;
import com.hms.Backend.doctor.repository.DressingRequestRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;

@Service
@RequiredArgsConstructor
public class DressingRequestService {

    private final DressingRequestRepository repository;

    @Transactional(readOnly = true)
    public List<DressingRequest> getAllRequests() {
        return repository.findAll(org.springframework.data.domain.Sort.by(org.springframework.data.domain.Sort.Direction.DESC, "createdAt"));
    }

    @Transactional
    public DressingRequest createRequest(DressingRequest request) {
        if (request.getStatus() == null || request.getStatus().isBlank()) {
            request.setStatus("Pending");
        }
        return repository.save(request);
    }
}
