package com.hms.Backend.doctor.service;

import com.hms.Backend.doctor.dto.CreateLabRequestDto;
import com.hms.Backend.doctor.dto.LabRequestItemResponseDto;
import com.hms.Backend.doctor.dto.LabRequestResponseDto;
import com.hms.Backend.doctor.model.DoctorLabRequest;
import com.hms.Backend.doctor.model.DoctorLabRequestItem;
import com.hms.Backend.doctor.model.DoctorLabTest;
import com.hms.Backend.doctor.model.enums.LabRequestItemStatus;
import com.hms.Backend.doctor.model.enums.LabRequestStatus;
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
        request.setDoctorId(doctor.getId());
        request.setPatientId(patient.getPatientId());
        request.setNotes(dto.getNotes());
        request.setClientRequestId(dto.getClientRequestId());
        request.setStatus(LabRequestStatus.PENDING);

        for (Long testId : dto.getTestIds()) {
            DoctorLabTest test = testRepository.findById(testId)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Test not found: " + testId));

            DoctorLabRequestItem item = new DoctorLabRequestItem();
            item.setTestId(test.getId());
            item.setStatus(LabRequestItemStatus.SENT_TO_LAB);
            request.addItem(item);
        }

        DoctorLabRequest savedRequest = requestRepository.save(request);
        return toDto(savedRequest);
    }

    public List<LabRequestResponseDto> getDoctorRequests() {
        String username = SecurityContextHolder.getContext().getAuthentication().getName();
        User doctor = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Doctor not found"));

        return requestRepository.findByDoctorIdOrderByCreatedAtDesc(doctor.getId())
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
        dto.setPatientId(request.getPatientId());
        dto.setDoctorId(request.getDoctorId());
        dto.setStatus(request.getStatus());
        dto.setNotes(request.getNotes());
        dto.setCreatedAt(request.getCreatedAt());
        dto.setItemCount(request.getItems().size());

        patientRepository.findByPatientId(request.getPatientId()).ifPresent(p -> dto.setPatientName(p.getName()));
        userRepository.findById(request.getDoctorId()).ifPresent(u -> dto.setDoctorName(u.getFullName()));

        dto.setItems(request.getItems().stream().map(this::toItemDto).collect(Collectors.toList()));
        
        return dto;
    }

    private LabRequestItemResponseDto toItemDto(DoctorLabRequestItem item) {
        LabRequestItemResponseDto dto = new LabRequestItemResponseDto();
        dto.setId(item.getId());
        dto.setTestId(item.getTestId());
        dto.setStatus(item.getStatus());
        dto.setAssignedTo(item.getAssignedTo());
        dto.setStartedAt(item.getStartedAt());
        dto.setCompletedAt(item.getCompletedAt());
        dto.setResultValue(item.getResultValue());

        testRepository.findById(item.getTestId()).ifPresent(t -> {
            dto.setTestName(t.getTestName());
            dto.setTestCode(t.getTestCode());
        });

        return dto;
    }
}
