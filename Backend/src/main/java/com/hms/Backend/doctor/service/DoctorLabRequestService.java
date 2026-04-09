package com.hms.Backend.doctor.service;

import static org.springframework.http.HttpStatus.BAD_REQUEST;

import java.util.ArrayList;
import java.util.List;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.hms.Backend.doctor.dto.DoctorLabRequestCreateRequestDto;
import com.hms.Backend.doctor.dto.DoctorLabRequestDto;
import com.hms.Backend.doctor.dto.DoctorLabRequestItemDto;
import com.hms.Backend.doctor.dto.DoctorLabRequestItemRequestDto;
import com.hms.Backend.doctor.dto.DoctorLabTestDto;
import com.hms.Backend.doctor.model.DoctorLabRequest;
import com.hms.Backend.doctor.model.DoctorLabRequestItem;
import com.hms.Backend.doctor.model.DoctorLabTest;
import com.hms.Backend.doctor.repository.DoctorLabRequestRepository;
import com.hms.Backend.doctor.repository.DoctorLabTestRepository;

@Service
@ConditionalOnProperty(name = "doctor.api.enabled", havingValue = "true", matchIfMissing = true)
public class DoctorLabRequestService {

    private final DoctorLabTestRepository doctorLabTestRepository;
    private final DoctorLabRequestRepository doctorLabRequestRepository;

    public DoctorLabRequestService(
        DoctorLabTestRepository doctorLabTestRepository,
        DoctorLabRequestRepository doctorLabRequestRepository
    ) {
        this.doctorLabTestRepository = doctorLabTestRepository;
        this.doctorLabRequestRepository = doctorLabRequestRepository;
    }

    @Transactional
    public List<DoctorLabTestDto> getLabTests(String query) {
        seedLabTestsIfEmpty();

        List<DoctorLabTest> tests;
        if (query == null || query.isBlank()) {
            tests = doctorLabTestRepository.findByActiveTrueOrderByTestCodeAsc();
        } else {
            String normalizedQuery = query.trim();
            tests = doctorLabTestRepository
                .findByActiveTrueAndTestCodeContainingIgnoreCaseOrActiveTrueAndTestNameContainingIgnoreCaseOrderByTestCodeAsc(
                    normalizedQuery,
                    normalizedQuery
                );
        }

        return tests.stream().map(this::toLabTestDto).toList();
    }

    @Transactional
    public DoctorLabRequestDto createLabRequest(DoctorLabRequestCreateRequestDto payload) {
        validateCreatePayload(payload);

        String clientRequestId = payload.getClientRequestId().trim();
        DoctorLabRequest existingRequest = doctorLabRequestRepository
            .findByClientRequestId(clientRequestId)
            .orElse(null);

        if (existingRequest != null) {
            return toLabRequestDto(existingRequest);
        }

        DoctorLabRequest request = new DoctorLabRequest();
        request.setClientRequestId(clientRequestId);
        request.setDoctorCode(payload.getDoctorCode().trim());
        request.setDoctorName(payload.getDoctorName().trim());
        request.setPatientCode(payload.getPatientCode().trim());
        request.setPatientName(payload.getPatientName().trim());
        request.setNotes(trimToNull(payload.getNotes()));
        request.setStatus("SENT_TO_LAB");

        List<DoctorLabRequestItem> items = new ArrayList<>();
        for (DoctorLabRequestItemRequestDto itemRequest : payload.getItems()) {
            DoctorLabRequestItem item = new DoctorLabRequestItem();
            item.setTestCode(itemRequest.getTestCode().trim());
            item.setTestName(itemRequest.getTestName().trim());
            item.setRequestedBefore(itemRequest.getRequestedBefore().trim());
            item.setSpecification(itemRequest.getSpecification().trim());
            item.setEmergency(Boolean.TRUE.equals(itemRequest.getEmergency()));
            items.add(item);
        }
        request.setItems(items);

        return toLabRequestDto(doctorLabRequestRepository.save(request));
    }

    @Transactional(readOnly = true)
    public List<DoctorLabRequestDto> getRequestsForLabTech(String status) {
        if (status == null || status.isBlank()) {
            return doctorLabRequestRepository.findAllByOrderBySentToLabAtDesc()
                .stream()
                .map(this::toLabRequestDto)
                .toList();
        }

        String normalizedStatus = status.trim().toUpperCase();
        return doctorLabRequestRepository.findByStatusOrderBySentToLabAtDesc(normalizedStatus)
            .stream()
            .map(this::toLabRequestDto)
            .toList();
    }

    private void validateCreatePayload(DoctorLabRequestCreateRequestDto payload) {
        if (payload == null) {
            throw new ResponseStatusException(BAD_REQUEST, "Lab request payload is required");
        }

        if (payload.getClientRequestId() == null || payload.getClientRequestId().isBlank()) {
            throw new ResponseStatusException(BAD_REQUEST, "Client request ID is required");
        }

        if (payload.getDoctorCode() == null || payload.getDoctorCode().isBlank()) {
            throw new ResponseStatusException(BAD_REQUEST, "Doctor code is required");
        }

        if (payload.getDoctorName() == null || payload.getDoctorName().isBlank()) {
            throw new ResponseStatusException(BAD_REQUEST, "Doctor name is required");
        }

        if (payload.getPatientCode() == null || payload.getPatientCode().isBlank()) {
            throw new ResponseStatusException(BAD_REQUEST, "Patient code is required");
        }

        if (payload.getPatientName() == null || payload.getPatientName().isBlank()) {
            throw new ResponseStatusException(BAD_REQUEST, "Patient name is required");
        }

        if (payload.getItems() == null || payload.getItems().isEmpty()) {
            throw new ResponseStatusException(BAD_REQUEST, "At least one test is required");
        }

        for (DoctorLabRequestItemRequestDto item : payload.getItems()) {
            if (item == null
                || item.getTestCode() == null || item.getTestCode().isBlank()
                || item.getTestName() == null || item.getTestName().isBlank()
                || item.getRequestedBefore() == null || item.getRequestedBefore().isBlank()
                || item.getSpecification() == null || item.getSpecification().isBlank()) {
                throw new ResponseStatusException(BAD_REQUEST, "Each test must include code, name, requested-before and specification");
            }
        }
    }

    private String trimToNull(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }

    private DoctorLabTestDto toLabTestDto(DoctorLabTest test) {
        DoctorLabTestDto dto = new DoctorLabTestDto();
        dto.setId(test.getId());
        dto.setCode(test.getTestCode());
        dto.setName(test.getTestName());
        return dto;
    }

    private DoctorLabRequestDto toLabRequestDto(DoctorLabRequest request) {
        DoctorLabRequestDto dto = new DoctorLabRequestDto();
        dto.setId(request.getId());
        dto.setDoctorCode(request.getDoctorCode());
        dto.setDoctorName(request.getDoctorName());
        dto.setPatientCode(request.getPatientCode());
        dto.setPatientName(request.getPatientName());
        dto.setStatus(request.getStatus());
        dto.setSentToLabAt(request.getSentToLabAt());
        dto.setUpdatedAt(request.getUpdatedAt());
        dto.setClientRequestId(request.getClientRequestId());
        dto.setNotes(request.getNotes());
        dto.setItems(
            request.getItems().stream().map(item -> {
                DoctorLabRequestItemDto itemDto = new DoctorLabRequestItemDto();
                itemDto.setId(item.getId());
                itemDto.setTestCode(item.getTestCode());
                itemDto.setTestName(item.getTestName());
                itemDto.setRequestedBefore(item.getRequestedBefore());
                itemDto.setSpecification(item.getSpecification());
                itemDto.setEmergency(item.getEmergency());
                return itemDto;
            }).toList()
        );
        return dto;
    }

    private void seedLabTestsIfEmpty() {
        if (doctorLabTestRepository.count() > 0) {
            return;
        }

        saveLabTestIfMissing("T01", "Complete Blood Count (CBC)");
        saveLabTestIfMissing("T02", "Lipid Profile");
        saveLabTestIfMissing("T03", "Liver Function Test (LFT)");
        saveLabTestIfMissing("T04", "Renal Function Test (RFT)");
        saveLabTestIfMissing("T05", "Thyroid Function Test (TFT)");
        saveLabTestIfMissing("T06", "X-Ray");
    }

    private void saveLabTestIfMissing(String code, String name) {
        if (doctorLabTestRepository.existsByTestCodeIgnoreCase(code)) {
            return;
        }

        DoctorLabTest test = new DoctorLabTest();
        test.setTestCode(code);
        test.setTestName(name);
        test.setActive(true);
        doctorLabTestRepository.save(test);
    }
}
