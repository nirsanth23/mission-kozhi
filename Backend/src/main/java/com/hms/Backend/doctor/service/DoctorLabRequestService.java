package com.hms.Backend.doctor.service;

import com.hms.Backend.doctor.dto.CreateLabRequestDto;
import com.hms.Backend.doctor.dto.LabRequestItemResponseDto;
import com.hms.Backend.doctor.dto.LabRequestResponseDto;
import com.hms.Backend.doctor.model.DoctorLabRequest;
import com.hms.Backend.doctor.model.DoctorLabRequestItem;
import com.hms.Backend.doctor.model.DoctorLabTest;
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

    @Transactional
    public LabRequestResponseDto createLabRequest(CreateLabRequestDto dto) {
        String username = SecurityContextHolder.getContext().getAuthentication().getName();
        User doctor = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Doctor not found"));

        PatientRegistration patient = patientRepository.findByPatientId(dto.getPatientId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Patient registration not found for ID: " + dto.getPatientId()));

        DoctorLabRequest request = new DoctorLabRequest();
        request.setDoctorCode(doctor.getUsername()); // Using username as doctorCode
        request.setDoctorName(doctor.getFullName());
        request.setPatientCode(patient.getPatientId());
        request.setPatientName(patient.getName());
        request.setNotes(dto.getNotes());
        request.setClientRequestId(dto.getClientRequestId());
        request.setStatus("SENT_TO_LAB");
        request.setSentToLabAt(LocalDateTime.now());
        request.setUpdatedAt(LocalDateTime.now());

        // Assuming dto.getTestIds() is now a list of testCodes or we look them up
        // If the DTO still has testIds, we fetch by ID then use the Code
        for (Long testId : dto.getTestIds()) {
            DoctorLabTest test = testRepository.findById(testId)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Test not found: " + testId));

            DoctorLabRequestItem item = new DoctorLabRequestItem();
            item.setTestCode(test.getTestCode());
            item.setTestName(test.getTestName());
            item.setStatus("SENT_TO_LAB");
            request.addItem(item);
        }

        DoctorLabRequest savedRequest = requestRepository.save(request);
        return toDto(savedRequest);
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

    private LabRequestResponseDto toDto(DoctorLabRequest request) {
        LabRequestResponseDto dto = new LabRequestResponseDto();
        dto.setId(request.getId());
        dto.setPatientId(request.getPatientCode());
        // Handling potential Long vs String ID mapping for frontend DTO compatibility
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
