package com.hms.Backend.lab.service;

import com.hms.Backend.admin.dto.LabTechnicianDto;
import com.hms.Backend.admin.model.LabTechnician;
import com.hms.Backend.admin.repository.LabTechnicianRepository;
import com.hms.Backend.doctor.model.DoctorLabRequestItem;
import com.hms.Backend.doctor.model.DoctorLabTest;
import com.hms.Backend.doctor.model.enums.LabRequestItemStatus;
import com.hms.Backend.doctor.repository.DoctorLabRequestItemRepository;
import com.hms.Backend.doctor.repository.DoctorLabTestRepository;
import com.hms.Backend.lab.dto.ActiveTestDto;
import com.hms.Backend.lab.dto.LabDashboardResponseDto;
import com.hms.Backend.lab.dto.LabRequestItemDto;
import com.hms.Backend.lab.model.Sample;
import com.hms.Backend.lab.model.enums.LabCategory;
import com.hms.Backend.lab.repository.SampleRepository;
import com.hms.Backend.login.model.User;
import com.hms.Backend.login.repository.UserRepository;
import com.hms.Backend.receptionist.repository.PatientRegistrationRepository;
import lombok.RequiredArgsConstructor;
import com.hms.Backend.doctor.model.DoctorLabRequest;
import com.hms.Backend.doctor.model.enums.LabRequestStatus;
import com.hms.Backend.doctor.repository.DoctorLabRequestRepository;
import com.hms.Backend.lab.dto.LabResultSubmissionDto;
import com.hms.Backend.lab.model.LabReport;
import com.hms.Backend.lab.model.LabResult;
import com.hms.Backend.lab.repository.LabReportRepository;
import com.hms.Backend.lab.repository.LabResultRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.UUID;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Random;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class LabPortalService {

    private final LabTechnicianRepository labTechnicianRepository;
    private final DoctorLabRequestItemRepository itemRepository;
    private final DoctorLabTestRepository testRepository;
    private final UserRepository userRepository;
    private final PatientRegistrationRepository patientRepository;
    private final SampleRepository sampleRepository;
    private final LabResultRepository resultRepository;
    private final LabReportRepository reportRepository;
    private final DoctorLabRequestRepository requestRepository;

    @Value("${app.upload.dir:uploads/lab}")
    private String uploadDir;

    public LabTechnicianDto getCurrentlyLoggedInTechnicianProfile() {
        String username = SecurityContextHolder.getContext().getAuthentication().getName();
        LabTechnician labTech = labTechnicianRepository.findByLabTechId(username)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Technician profile not found"));
        return toDto(labTech);
    }

    public List<LabRequestItemDto> getLabRequests(String statusStr) {
        LabTechnicianDto profile = getCurrentlyLoggedInTechnicianProfile();
        LabCategory category = normalizeLabCategory(profile.getAssignedLab());

        List<DoctorLabRequestItem> items;
        if (statusStr == null || "All".equalsIgnoreCase(statusStr)) {
            items = itemRepository.findByLabCategory(category);
        } else {
            try {
                LabRequestItemStatus status = LabRequestItemStatus.valueOf(statusStr.toUpperCase());
                items = itemRepository.findByLabCategoryAndStatus(category, status);
            } catch (IllegalArgumentException e) {
                return List.of();
            }
        }

        return items.stream().map(this::toItemDto).collect(Collectors.toList());
    }

    @Transactional
    public LabRequestItemDto takeTest(Long itemId) {
        String username = SecurityContextHolder.getContext().getAuthentication().getName();
        LabTechnicianDto profile = getCurrentlyLoggedInTechnicianProfile();
        LabCategory technicianLab = normalizeLabCategory(profile.getAssignedLab());

        // Pessimistic Locking
        DoctorLabRequestItem item = itemRepository.findByIdForUpdate(itemId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Test order not found"));

        // Validate Lab Access
        DoctorLabTest test = testRepository.findById(item.getTestId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Test definition not found"));
        
        if (test.getLabCategory() != technicianLab) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "This test belongs to " + test.getLabCategory() + " lab.");
        }

        // Validate Status
        if (item.getStatus() != LabRequestItemStatus.SENT_TO_LAB || item.getAssignedTo() != null) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This test has already been taken or processed.");
        }

        // Update Item
        item.setStatus(LabRequestItemStatus.IN_PROGRESS);
        item.setAssignedTo(username);
        item.setStartedAt(LocalDateTime.now());
        itemRepository.save(item);

        // Generate Barcode & Create Sample
        String barcode = generateBarcode(technicianLab);
        Sample sample = new Sample();
        sample.setSampleType(test.getSampleType());
        sample.setBarcodeNumber(barcode);
        sample.setStatus("PENDING");
        sample.setRequestItem(item);
        sampleRepository.save(sample);

        // Update link in item (using the existing barcode column if present, or just trust the Sample table)
        item.setBarcode(barcode);
        itemRepository.save(item);

        return toItemDto(item);
    }

    public LabDashboardResponseDto getDashboardStats() {
        LabTechnicianDto profile = getCurrentlyLoggedInTechnicianProfile();
        String username = SecurityContextHolder.getContext().getAuthentication().getName();
        LabCategory category = normalizeLabCategory(profile.getAssignedLab());

        return LabDashboardResponseDto.builder()
                .pendingTests(itemRepository.countPendingByLabCategory(category))
                .myInProgress(itemRepository.countByAssignedToAndStatus(username, LabRequestItemStatus.IN_PROGRESS))
                .mySampleCollected(itemRepository.countByAssignedToAndStatus(username, LabRequestItemStatus.SAMPLE_COLLECTED))
                .myProcessing(itemRepository.countByAssignedToAndStatus(username, LabRequestItemStatus.PROCESSING))
                .myCompleted(itemRepository.countByAssignedToAndStatus(username, LabRequestItemStatus.COMPLETED))
                .build();
    }

    @Transactional
    public LabRequestItemDto collectSample(Long itemId) {
        String username = SecurityContextHolder.getContext().getAuthentication().getName();
        DoctorLabRequestItem item = itemRepository.findById(itemId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Test not found"));

        if (!username.equals(item.getAssignedTo())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "This test is assigned to another technician.");
        }

        if (item.getStatus() != LabRequestItemStatus.IN_PROGRESS) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid status transition for sample collection.");
        }

        Sample sample = sampleRepository.findByRequestItem(item)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Sample record missing for item"));

        sample.setStatus("COLLECTED");
        sample.setCollectedAt(LocalDateTime.now());
        sampleRepository.save(sample);

        item.setStatus(LabRequestItemStatus.SAMPLE_COLLECTED);
        item.setSampleStatus("COLLECTED");
        itemRepository.save(item);

        return toItemDto(item);
    }

    @Transactional
    public LabRequestItemDto sendToMachine(Long itemId) {
        String username = SecurityContextHolder.getContext().getAuthentication().getName();
        DoctorLabRequestItem item = itemRepository.findById(itemId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Test not found"));

        if (!username.equals(item.getAssignedTo())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "This test is assigned to another technician.");
        }

        if (item.getStatus() != LabRequestItemStatus.SAMPLE_COLLECTED) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid status transition. Sample must be collected first.");
        }

        Sample sample = sampleRepository.findByRequestItem(item)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Sample record missing for item"));

        sample.setStatus("SENT_TO_MACHINE");
        sample.setSentToMachineAt(LocalDateTime.now());
        sampleRepository.save(sample);

        item.setStatus(LabRequestItemStatus.PROCESSING);
        itemRepository.save(item);

        return toItemDto(item);
    }

    public List<ActiveTestDto> getMyActiveTests() {
        String username = SecurityContextHolder.getContext().getAuthentication().getName();
        List<DoctorLabRequestItem> activeItems = itemRepository.findActiveTestsForTechnician(username);

        return activeItems.stream().map(item -> {
            String patientName = patientRepository.findByPatientId(item.getRequest().getPatientId())
                    .map(p -> p.getName()).orElse("Unknown");

            return ActiveTestDto.builder()
                    .itemId(item.getId())
                    .testName(testRepository.findById(item.getTestId()).map(t -> t.getTestName()).orElse("Unknown"))
                    .patientName(patientName)
                    .status(item.getStatus())
                    .sampleCollected(item.getStatus() == LabRequestItemStatus.SAMPLE_COLLECTED || 
                                     item.getStatus() == LabRequestItemStatus.PROCESSING || 
                                     item.getStatus() == LabRequestItemStatus.COMPLETED)
                    .sentToMachine(item.getStatus() == LabRequestItemStatus.PROCESSING || 
                                   item.getStatus() == LabRequestItemStatus.COMPLETED)
                    .resultsEntered(item.getStatus() == LabRequestItemStatus.COMPLETED)
                    .barcodeNumber(item.getBarcode())
                    .build();
        }).collect(Collectors.toList());
    }

    @Transactional
    public void submitResult(Long itemId, LabResultSubmissionDto submission, MultipartFile file) {
        String username = SecurityContextHolder.getContext().getAuthentication().getName();
        DoctorLabRequestItem item = itemRepository.findById(itemId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Test not found"));

        if (!username.equals(item.getAssignedTo())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "This test is assigned to another technician.");
        }

        if (item.getStatus() != LabRequestItemStatus.PROCESSING) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid status transition. Test must be in processing.");
        }

        LabResult result = new LabResult();
        result.setRequestItem(item);
        result.setSubmittedBy(username);
        result.setSubmittedAt(LocalDateTime.now());

        if (submission != null) {
            result.setValueNumber(submission.getValueNumber());
            result.setUnit(submission.getUnit());
            result.setValueText(submission.getValueText());
        }

        if (file != null && !file.isEmpty()) {
            try {
                String fileName = UUID.randomUUID().toString() + "_" + file.getOriginalFilename();
                Path path = Paths.get(uploadDir).resolve(fileName);
                Files.createDirectories(path.getParent());
                Files.copy(file.getInputStream(), path);
                result.setFileUrl("/uploads/lab/" + fileName);
            } catch (IOException e) {
                throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to store file", e);
            }
        }

        resultRepository.save(result);

        // Update Item
        item.setStatus(LabRequestItemStatus.COMPLETED);
        item.setCompletedAt(LocalDateTime.now());
        itemRepository.save(item);

        // Check Parent Request
        checkAndGenerateReport(item.getRequest());
    }

    private void checkAndGenerateReport(DoctorLabRequest request) {
        boolean allCompleted = request.getItems().stream()
                .allMatch(i -> i.getStatus() == LabRequestItemStatus.COMPLETED);

        if (allCompleted) {
            request.setStatus(LabRequestStatus.COMPLETED);
            requestRepository.save(request);

            // Generate Report Record
            String patientName = patientRepository.findByPatientId(request.getPatientId())
                    .map(p -> p.getName()).orElse("Unknown");

            LabReport report = LabReport.builder()
                    .requestId(request.getId())
                    .patientId(request.getPatientId())
                    .doctorId(request.getDoctorId())
                    .generatedAt(LocalDateTime.now())
                    .reportSummary("Lab results for " + patientName + " — " + request.getItems().size() + " tests completed")
                    .status("GENERATED")
                    .build();

            reportRepository.save(report);
        }
    }

    public LabReport getReport(Long requestId) {
        return reportRepository.findByRequestId(requestId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Report not found or request not yet completed."));
    }

    private LabRequestItemDto toItemDto(DoctorLabRequestItem item) {
        LabRequestItemDto dto = new LabRequestItemDto();
        dto.setItemId(item.getId());
        dto.setRequestId(item.getRequest().getId());
        dto.setPatientId(item.getRequest().getPatientId());
        dto.setStatus(item.getStatus());
        dto.setOrderedAt(item.getRequest().getCreatedAt());
        dto.setBarcode(item.getBarcode());

        // Fetch Test Details
        testRepository.findById(item.getTestId()).ifPresent(t -> {
            dto.setTestName(t.getTestName());
            dto.setTestCode(t.getTestCode());
            dto.setSampleType(t.getSampleType().name());
            dto.setResultType(t.getResultType().name());
        });

        // Fetch Patient Name
        patientRepository.findByPatientId(item.getRequest().getPatientId())
                .ifPresent(p -> dto.setPatientName(p.getName()));

        // Fetch Doctor Name
        userRepository.findById(item.getRequest().getDoctorId())
                .ifPresent(u -> dto.setDoctorName(u.getFullName()));

        // Assigned Technician Name
        if (item.getAssignedTo() != null) {
            userRepository.findByUsername(item.getAssignedTo())
                    .ifPresent(u -> dto.setAssignedToName(u.getFullName()));
        }

        dto.setAvailable(item.getStatus() == LabRequestItemStatus.SENT_TO_LAB && item.getAssignedTo() == null);
        
        return dto;
    }

    private LabCategory normalizeLabCategory(String raw) {
        if (raw == null) return LabCategory.MICROBIOLOGY;
        return LabCategory.valueOf(raw.toUpperCase().replace(" LAB", "").trim());
    }

    private String generateBarcode(LabCategory category) {
        String code = category.name().substring(0, 3);
        long ts = System.currentTimeMillis() % 1000000;
        int rand = new Random().nextInt(9000) + 1000;
        return String.format("LAB-%s-%d-%d", code, ts, rand);
    }

    private LabTechnicianDto toDto(LabTechnician labTech) {
        LabTechnicianDto dto = new LabTechnicianDto();
        dto.setId(labTech.getId());
        dto.setName(labTech.getName());
        dto.setLabTechId(labTech.getLabTechId());
        dto.setAssignedLab(labTech.getAssignedLab());
        dto.setProfilePic(labTech.getProfilePic());
        return dto;
    }
}
