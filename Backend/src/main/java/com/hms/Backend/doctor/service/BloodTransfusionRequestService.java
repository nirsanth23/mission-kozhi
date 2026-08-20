package com.hms.Backend.doctor.service;

import com.hms.Backend.doctor.model.BloodTransfusionRequest;
import com.hms.Backend.doctor.repository.BloodTransfusionRequestRepository;
import com.hms.Backend.receptionist.model.PatientRegistration;
import com.hms.Backend.receptionist.repository.PatientRegistrationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class BloodTransfusionRequestService {

    private final BloodTransfusionRequestRepository repository;
    private final PatientRegistrationRepository patientRegistrationRepository;
    private final com.hms.Backend.admin.repository.BloodRequestRepository bloodRequestRepository;
    private final com.hms.Backend.admin.repository.AdminNotificationRepository adminNotificationRepository;

    @Transactional(readOnly = true)
    public List<BloodTransfusionRequest> getPendingRequests() {
        return repository.findAll(org.springframework.data.domain.Sort.by(org.springframework.data.domain.Sort.Direction.DESC, "createdAt"));
    }

    @Transactional
    public BloodTransfusionRequest createRequest(BloodTransfusionRequest request) {
        validateRequest(request);

        if (request.getStatus() == null || request.getStatus().isBlank()) {
            request.setStatus("Pending");
        }

        if (request.getUrgency() == null || request.getUrgency().isBlank()) {
            request.setUrgency(request.getUnits() >= 3 ? "Emergency" : "Urgent");
        }

        // Deduplication check: verify if an identical request for the same patient, blood group, and units was created in the last 10 seconds
        LocalDateTime tenSecondsAgo = LocalDateTime.now().minusSeconds(10);
        List<BloodTransfusionRequest> recentDuplicates = repository.findByPatientIdOrderByCreatedAtDesc(request.getPatientId());
        if (!recentDuplicates.isEmpty()) {
            BloodTransfusionRequest recent = recentDuplicates.get(0);
            if (recent.getCreatedAt() != null && recent.getCreatedAt().isAfter(tenSecondsAgo)
                    && recent.getBloodGroup().equals(request.getBloodGroup())
                    && recent.getUnits().equals(request.getUnits())) {
                org.slf4j.LoggerFactory.getLogger(BloodTransfusionRequestService.class).info("Prevented duplicate blood transfusion request submission for patient {}", request.getPatientId());
                return recent;
            }
        }

        request.setCreatedAt(LocalDateTime.now());
        org.slf4j.LoggerFactory.getLogger(BloodTransfusionRequestService.class).info("Saving new BloodTransfusionRequest: {}", request);
        BloodTransfusionRequest saved = repository.save(request);

        // Notify Admin Portal
        try {
            com.hms.Backend.admin.model.AdminNotification notif = new com.hms.Backend.admin.model.AdminNotification();
            notif.setTitle("New Blood Request from Doctor");
            notif.setMessage("Doctor requested " + saved.getUnits() + " unit" + (saved.getUnits() > 1 ? "s" : "") + " of " + saved.getBloodGroup() + " blood for patient " + saved.getPatientName() + " (" + saved.getPatientId() + ").");
            notif.setType("BLOOD_REQUEST");
            notif.setRead(false);
            notif.setCreatedAt(LocalDateTime.now());
            notif.setRelatedUserId(saved.getPatientId());
            adminNotificationRepository.save(notif);
        } catch (Exception e) {
            org.slf4j.LoggerFactory.getLogger(BloodTransfusionRequestService.class).error("Failed to create admin notification for blood request: {}", e.getMessage());
        }

        return saved;
    }

    private void validateRequest(BloodTransfusionRequest request) {
        if (request == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Request details are required");
        }
        if (request.getPatientId() == null || request.getPatientId().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Patient ID is required");
        }
        
        Optional<PatientRegistration> patientOpt = patientRegistrationRepository.findByPatientId(request.getPatientId().trim());
        if (patientOpt.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid Patient ID: Patient is not registered in the system.");
        }
        
        request.setPatientName(patientOpt.get().getName());

        if (request.getBloodGroup() == null || request.getBloodGroup().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Blood Group is required");
        }
        if (request.getUnits() == null || request.getUnits() <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Quantity in units must be greater than 0");
        }
    }
}
