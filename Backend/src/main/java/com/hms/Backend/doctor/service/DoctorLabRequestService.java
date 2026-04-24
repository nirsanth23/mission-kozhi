package com.hms.Backend.doctor.service;

import com.hms.Backend.doctor.dto.DoctorLabRequestCreateRequestDto;
import com.hms.Backend.doctor.dto.DoctorLabRequestItemRequestDto;
import com.hms.Backend.doctor.dto.DoctorLabTestDto;
import com.hms.Backend.doctor.dto.LabRequestItemResponseDto;
import com.hms.Backend.doctor.dto.LabRequestResponseDto;
import com.hms.Backend.doctor.model.DoctorLabRequest;
import com.hms.Backend.doctor.model.DoctorLabRequestItem;
import com.hms.Backend.doctor.model.DoctorLabTest;
import com.hms.Backend.doctor.model.PatientVisit;
import com.hms.Backend.doctor.repository.DoctorLabRequestItemRepository;
import com.hms.Backend.doctor.repository.DoctorLabRequestRepository;
import com.hms.Backend.doctor.repository.DoctorLabTestRepository;
import com.hms.Backend.login.model.User;
import com.hms.Backend.login.repository.UserRepository;
import com.hms.Backend.receptionist.model.PatientRegistration;
import com.hms.Backend.receptionist.repository.PatientRegistrationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class DoctorLabRequestService {

    private final DoctorLabRequestRepository requestRepository;
    private final DoctorLabRequestItemRepository itemRepository;
    private final DoctorLabTestRepository testRepository;
    private final UserRepository userRepository;
    private final PatientRegistrationRepository patientRepository;
    private final PatientVisitService patientVisitService;

    @Transactional
    public LabRequestResponseDto createLabRequest(DoctorLabRequestCreateRequestDto dto) {
        PatientRegistration patient = patientRepository.findByPatientId(dto.getPatientCode())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, 
                    "Patient not found with ID: " + dto.getPatientCode()));

        DoctorLabRequest request = new DoctorLabRequest();
        request.setClientRequestId(dto.getClientRequestId());
        request.setDoctorCode(dto.getDoctorCode());
        request.setDoctorName(dto.getDoctorName());
        request.setPatientCode(dto.getPatientCode());
        request.setPatientName(dto.getPatientName());
        request.setStatus("SENT_TO_LAB");
        request.setSentToLabAt(LocalDateTime.now());
        request.setUpdatedAt(LocalDateTime.now());

        List<DoctorLabRequestItem> items = dto.getItems().stream()
                .map(itemRequest -> createRequestItem(itemRequest))
                .collect(Collectors.toList());
        
        request.setItems(items);
        items.forEach(item -> item.setRequest(request));

        DoctorLabRequest savedRequest = requestRepository.save(request);
        
        // Create a patient visit record for this lab request
        PatientVisit visit = patientVisitService.createVisit(
            dto.getPatientCode(),
            dto.getDoctorCode(),
            "lab_request",
            null
        );
        savedRequest.setVisitId(visit.getVisitId());
        requestRepository.save(savedRequest);
        
        return toDto(savedRequest);
    }

    private DoctorLabRequestItem createRequestItem(DoctorLabRequestItemRequestDto itemRequest) {
        DoctorLabRequestItem item = new DoctorLabRequestItem();
        item.setTestCode(itemRequest.getTestCode());
        item.setTestName(itemRequest.getTestName());
        item.setRequestedBefore(itemRequest.getRequestedBefore());
        item.setSpecification(itemRequest.getSpecification());
        item.setEmergency(itemRequest.getEmergency() != null ? itemRequest.getEmergency() : false);
        item.setStatus("SENT_TO_LAB");
        return item;
    }

    public List<LabRequestResponseDto> getDoctorRequests() {
        String username = SecurityContextHolder.getContext().getAuthentication().getName();
        
        return requestRepository.findByDoctorCodeOrderBySentToLabAtDesc(username)
                .stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    public LabRequestResponseDto getRequestById(Long id) {
        DoctorLabRequest request = requestRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Lab request not found"));
        
        return toDto(request);
    }

    @Transactional(readOnly = true)
    public List<DoctorLabTestDto> getAvailableTests() {
        return testRepository.findByActiveTrueOrderByTestCodeAsc()
                .stream()
                .map(this::toTestDto)
                .collect(Collectors.toList());
    }

    private DoctorLabTestDto toTestDto(DoctorLabTest test) {
        DoctorLabTestDto dto = new DoctorLabTestDto();
        dto.setId(test.getId());
        dto.setCode(test.getTestCode());
        dto.setName(test.getTestName());
        return dto;
    }

    private LabRequestResponseDto toDto(DoctorLabRequest request) {
        LabRequestResponseDto dto = new LabRequestResponseDto();
        dto.setId(request.getId());
        dto.setPatientId(request.getPatientCode());
        dto.setStatus(request.getStatus());
        dto.setNotes(request.getNotes());
        dto.setCreatedAt(request.getSentToLabAt());
        dto.setItemCount(request.getItems().size());
        dto.setPatientName(request.getPatientName());
        dto.setDoctorName(request.getDoctorName());

        dto.setItems(request.getItems().stream().map(this::toItemDto).collect(Collectors.toList()));
        
        return dto;
    }

    private LabRequestItemResponseDto toItemDto(DoctorLabRequestItem item) {
        LabRequestItemResponseDto dto = new LabRequestItemResponseDto();
        dto.setId(item.getId());
        dto.setTestCode(item.getTestCode());
        dto.setTestName(item.getTestName());
        dto.setStatus(item.getStatus());
        dto.setAssignedTo(item.getAssignedTo());
        dto.setStartedAt(item.getStartedAt());
        dto.setCompletedAt(item.getCompletedAt());
        dto.setResultValue(item.getResultValue());

        return dto;
    }
}
