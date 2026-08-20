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
import com.hms.Backend.doctor.repository.DoctorLabRequestRepository;
import com.hms.Backend.doctor.repository.DoctorLabTestRepository;
import com.hms.Backend.receptionist.repository.PatientRegistrationRepository;
import com.hms.Backend.admin.model.AdminServiceLabPricing;
import com.hms.Backend.admin.repository.AdminServiceLabPricingRepository;
import com.hms.Backend.receptionist.model.LabTestPayment;
import com.hms.Backend.receptionist.service.LabTestPaymentService;
import com.hms.Backend.doctor.dto.LabResultDto;
import com.hms.Backend.lab.model.LabResult;
import com.hms.Backend.lab.model.LabReportPdf;
import com.hms.Backend.lab.repository.LabResultRepository;
import com.hms.Backend.lab.repository.LabReportPdfRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

// Handles the ordering of lab tests and fetching test results for patients.
@Service
@RequiredArgsConstructor
public class DoctorLabRequestService {

    private final DoctorLabRequestRepository requestRepository;
    private final DoctorLabTestRepository testRepository;
    private final PatientRegistrationRepository patientRepository;
    private final PatientVisitService patientVisitService;
    private final AdminServiceLabPricingRepository pricingRepository;
    private final LabTestPaymentService labTestPaymentService;
    private final LabResultRepository labResultRepository;
    private final LabReportPdfRepository labReportPdfRepository;
    private final com.hms.Backend.receptionist.service.ReceptionistNotificationService receptionistNotificationService;

    @Transactional
    // Sets up and registers a brand new lab request into the database
    public LabRequestResponseDto createLabRequest(DoctorLabRequestCreateRequestDto dto) {
        patientRepository.findByPatientId(dto.getPatientCode())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, 
                    "Patient not found with ID: " + dto.getPatientCode()));

        DoctorLabRequest request = new DoctorLabRequest();
        request.setClientRequestId(dto.getClientRequestId());
        request.setDoctorCode(dto.getDoctorCode());
        request.setDoctorName(dto.getDoctorName());
        request.setPatientCode(dto.getPatientCode());
        request.setPatientName(dto.getPatientName());
        request.setStatus("PENDING");
        request.setSentToLabAt(LocalDateTime.now());
        request.setUpdatedAt(LocalDateTime.now());
        request.setVisitId(resolveVisitId(dto));

        List<DoctorLabRequestItem> items = dto.getItems().stream()
                .map(itemRequest -> createRequestItem(itemRequest))
                .collect(Collectors.toList());
        
        request.setItems(items);
        items.forEach(item -> item.setRequest(request));

        DoctorLabRequest savedRequest = requestRepository.save(request);

        // Auto-generate single payment for the request
        LabTestPayment payment = new LabTestPayment();
        payment.setRequestId(savedRequest.getId());
        payment.setPatientName(dto.getPatientName());
        payment.setPatientCode(dto.getPatientCode());
        payment.setDoctorName(dto.getDoctorName());
        payment.setDate(java.time.LocalDate.now());
        payment.setStatus("Pending");
        payment.setMethod("-");

        double totalAmount = 0.0;

        for (DoctorLabRequestItem item : savedRequest.getItems()) {
            com.hms.Backend.receptionist.model.LabTestPaymentItem paymentItem = new com.hms.Backend.receptionist.model.LabTestPaymentItem();
            paymentItem.setTestName(item.getTestName());
            paymentItem.setTestCode(item.getTestCode());

            AdminServiceLabPricing pricing = pricingRepository.findByTestCodeIgnoreCase(item.getTestCode()).orElse(null);
            double amount = 0.0;
            if (pricing != null && pricing.getCharge() != null) {
                amount = pricing.getCharge().doubleValue();
            }
            paymentItem.setAmount(amount);
            totalAmount += amount;

            payment.getItems().add(paymentItem);
        }

        if (!savedRequest.getItems().isEmpty()) {
            payment.setTestName(savedRequest.getItems().get(0).getTestName() + (savedRequest.getItems().size() > 1 ? " + " + (savedRequest.getItems().size() - 1) + " more" : ""));
            payment.setTestCode(savedRequest.getItems().get(0).getTestCode());
        } else {
            payment.setTestName("Unknown Test");
            payment.setTestCode("UNK");
        }
        payment.setAmount(totalAmount);

        labTestPaymentService.createPayment(payment);

        // Notify Receptionist about the new Lab Test request for billing & coordination
        try {
            String testSummary = payment.getTestName();
            String notifTitle = "Lab Test Requested: " + dto.getPatientName();
            String notifMsg = "Dr. " + (dto.getDoctorName() != null ? dto.getDoctorName() : "Doctor") 
                    + " ordered " + testSummary + " for patient " + dto.getPatientName() 
                    + " (" + dto.getPatientCode() + "). Pending billing payment.";
            receptionistNotificationService.createNotification(
                    notifTitle,
                    notifMsg,
                    "LAB_REQUEST",
                    "/receptionist/payments/general-fee?tab=lab"
            );
        } catch (Exception ex) {
            System.err.println("Failed to trigger receptionist lab request notification: " + ex.getMessage());
        }
        
        return toDto(savedRequest);
    }

    private Long resolveVisitId(DoctorLabRequestCreateRequestDto dto) {
        if (dto.getVisitId() != null) {
            PatientVisit visit = patientVisitService.getVisitOrThrow(dto.getVisitId());
            if (!dto.getPatientCode().equalsIgnoreCase(visit.getPatientCode()) || !dto.getDoctorCode().equalsIgnoreCase(visit.getDoctorCode())) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "visitId does not match doctor/patient for this lab request");
            }
            return visit.getVisitId();
        }

        PatientVisit visit = patientVisitService.createVisit(
            dto.getPatientCode(),
            dto.getDoctorCode(),
            "lab_request",
            null
        );
        return visit.getVisitId();
    }

    private DoctorLabRequestItem createRequestItem(DoctorLabRequestItemRequestDto itemRequest) {
        DoctorLabRequestItem item = new DoctorLabRequestItem();
        item.setTestCode(itemRequest.getTestCode());
        item.setTestName(itemRequest.getTestName());
        item.setRequestedBefore(itemRequest.getRequestedBefore());
        item.setSpecification(itemRequest.getSpecification());
        item.setEmergency(Boolean.TRUE.equals(itemRequest.getEmergency()));
        item.setStatus("PENDING");
        return item;
    }

    // Retrieves a complete list of doctor requests from the system
    public List<LabRequestResponseDto> getDoctorRequests() {
        String username = SecurityContextHolder.getContext().getAuthentication().getName();
        
        return requestRepository.findByDoctorCodeOrderBySentToLabAtDesc(username)
                .stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    // Pulls up the specific details for the requested request by id
    public LabRequestResponseDto getRequestById(Long id) {
        if (id == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Lab request id is required");
        }

        DoctorLabRequest request = requestRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Lab request not found"));
        
        return toDto(request);
    }

    @Transactional(readOnly = true)
    // Retrieves a complete list of available tests from the system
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
        dto.setVisitId(request.getVisitId());
        dto.setItemCount(request.getItems().size());
        dto.setPatientName(request.getPatientName());
        dto.setDoctorName(request.getDoctorName());

        dto.setItems(request.getItems().stream().map(this::toItemDto).collect(Collectors.toList()));
        
        return dto;
    }

    private LabRequestItemResponseDto toItemDto(DoctorLabRequestItem item) {
        LabRequestItemResponseDto dto = new LabRequestItemResponseDto();
        dto.setId(item.getId());
        if (item.getRequest() != null) {
            dto.setPatientCode(item.getRequest().getPatientCode());
            dto.setPatientName(item.getRequest().getPatientName());
        }
        dto.setTestCode(item.getTestCode());
        dto.setTestName(item.getTestName());
        dto.setStatus(item.getStatus());
        dto.setEmergency(item.getEmergency());
        dto.setAssignedTo(item.getAssignedTo());
        dto.setStartedAt(item.getStartedAt());
        dto.setCompletedAt(item.getCompletedAt());
        dto.setResultValue(item.getResultValue());

        // Fetch LabResult
        labResultRepository.findByRequestItemId(item.getId()).ifPresent(result -> {
            LabResultDto resDto = new LabResultDto();
            resDto.setId(result.getId());
            resDto.setValueNumber(result.getValueNumber());
            resDto.setUnit(result.getUnit());
            resDto.setValueText(result.getValueText());
            resDto.setResultData(result.getResultData());
            resDto.setReferenceFlags(result.getReferenceFlags());
            resDto.setSubmittedAt(result.getSubmittedAt());
            resDto.setSubmittedBy(result.getSubmittedBy());
            resDto.setOverallComments(result.getOverallComments());
            if (result.getResultStatus() != null) {
                resDto.setResultStatus(result.getResultStatus().name());
            }
            resDto.setValidatedBy(result.getValidatedBy());
            resDto.setValidatedAt(result.getValidatedAt());
            resDto.setValidationNotes(result.getValidationNotes());
            dto.setResult(resDto);
        });

        // Fetch Pdf Url
        labReportPdfRepository.findByRequestItemId(item.getId()).ifPresent(pdf -> {
            dto.setPdfUrl(pdf.getPdfUrl());
        });

        return dto;
    }

    public LabRequestItemResponseDto getRequestItemById(Long itemId) {
        return requestRepository.findAll().stream()
                .flatMap(req -> req.getItems().stream())
                .filter(item -> item.getId().equals(itemId))
                .findFirst()
                .map(this::toItemDto)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Item not found with id: " + itemId));
    }
}
