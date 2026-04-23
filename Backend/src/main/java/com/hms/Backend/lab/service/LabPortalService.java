package com.hms.Backend.lab.service;

import com.hms.Backend.admin.dto.LabTechnicianDto;
import com.hms.Backend.admin.model.LabTechnician;
import com.hms.Backend.admin.repository.LabTechnicianRepository;
import com.hms.Backend.admin.repository.DoctorRepository;
import com.hms.Backend.doctor.model.DoctorLabRequestItem;
import com.hms.Backend.doctor.model.DoctorLabTest;
import com.hms.Backend.doctor.repository.DoctorLabRequestItemRepository;
import com.hms.Backend.doctor.repository.DoctorLabTestRepository;
import com.hms.Backend.admin.model.AdminServiceLabPricing;
import com.hms.Backend.admin.model.AdminServiceLabNursePricingSection;
import com.hms.Backend.admin.repository.AdminServiceLabPricingRepository;
import com.hms.Backend.admin.repository.AdminServiceLabNursePricingSectionRepository;
import com.hms.Backend.lab.dto.ActiveTestDto;
import com.hms.Backend.lab.dto.LabAvailabilityDto;
import com.hms.Backend.lab.dto.LabResultTemplateDto;
import com.hms.Backend.lab.dto.LabDashboardResponseDto;
import com.hms.Backend.lab.dto.LabRequestItemDto;
import com.hms.Backend.lab.model.Sample;
import com.hms.Backend.lab.model.enums.LabCategory;
import com.hms.Backend.lab.repository.SampleRepository;
import com.hms.Backend.login.repository.UserRepository;
import com.hms.Backend.receptionist.repository.PatientRegistrationRepository;
import lombok.RequiredArgsConstructor;
import com.hms.Backend.doctor.model.DoctorLabRequest;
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
    private final DoctorRepository doctorRepository;
    private final AdminServiceLabPricingRepository pricingRepository;
    private final AdminServiceLabNursePricingSectionRepository sectionRepository;
    private final LabResultTemplateService templateService;

    @Value("${app.upload.dir:uploads/lab}")
    private String uploadDir;

    // Status Constants for consistency
    private static final String STATUS_SENT = "SENT_TO_LAB";
    private static final String STATUS_IN_PROGRESS = "IN_PROGRESS";
    private static final String STATUS_SAMPLE_COLLECTED = "SAMPLE_COLLECTED";
    private static final String STATUS_PROCESSING = "PROCESSING";
    private static final String STATUS_COMPLETED = "COMPLETED";

    public LabTechnicianDto getCurrentlyLoggedInTechnicianProfile() {
        String username = SecurityContextHolder.getContext().getAuthentication().getName();
        LabTechnician labTech = labTechnicianRepository.findByLabTechId(username)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Technician profile not found"));
        return resolveProfileDto(labTech);
    }

    public List<LabRequestItemDto> getLabRequests(String statusStr) {
        LabTechnicianDto profile = getCurrentlyLoggedInTechnicianProfile();
        LabCategory category = normalizeLabCategory(profile.getAssignedLab());

        List<DoctorLabRequestItem> items;
        if (statusStr == null || "All".equalsIgnoreCase(statusStr)) {
            items = itemRepository.findByLabCategory(category);
        } else {
            items = itemRepository.findByLabCategoryAndStatus(category, statusStr.toUpperCase());
        }

        return items.stream().map(this::toItemDto).collect(Collectors.toList());
    }

    @Transactional
    public LabRequestItemDto takeTest(Long itemId) {
        String username = SecurityContextHolder.getContext().getAuthentication().getName();
        LabTechnicianDto profile = getCurrentlyLoggedInTechnicianProfile();
        LabCategory technicianLab = normalizeLabCategory(profile.getAssignedLab());

        DoctorLabRequestItem item = itemRepository.findByIdForUpdate(itemId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Test order not found"));

        DoctorLabTest test = testRepository.findByTestCodeIgnoreCase(item.getTestCode())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Test definition not found"));
        
        if (test.getLabCategory() != technicianLab) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "This test belongs to " + test.getLabCategory() + " lab.");
        }

        if (!STATUS_SENT.equals(item.getStatus()) || item.getAssignedTo() != null) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This test has already been taken or processed.");
        }

        item.setStatus(STATUS_IN_PROGRESS);
        item.setAssignedTo(username);
        item.setStartedAt(LocalDateTime.now());
        itemRepository.save(item);

        String barcode = generateBarcode(technicianLab);
        Sample sample = new Sample();
        sample.setSampleType(test.getSampleType());
        sample.setBarcodeNumber(barcode);
        sample.setStatus("PENDING");
        sample.setRequestItem(item);
        sampleRepository.save(sample);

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
                .myInProgress(itemRepository.countByAssignedToAndStatus(username, STATUS_IN_PROGRESS))
                .mySampleCollected(itemRepository.countByAssignedToAndStatus(username, STATUS_SAMPLE_COLLECTED))
                .myProcessing(itemRepository.countByAssignedToAndStatus(username, STATUS_PROCESSING))
                .myCompleted(itemRepository.countByAssignedToAndStatus(username, STATUS_COMPLETED))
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

        if (!STATUS_IN_PROGRESS.equals(item.getStatus())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid status transition.");
        }

        Sample sample = sampleRepository.findByRequestItem(item)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Sample missing"));

        sample.setStatus("COLLECTED");
        sample.setCollectedAt(LocalDateTime.now());
        sampleRepository.save(sample);

        item.setStatus(STATUS_SAMPLE_COLLECTED);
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
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Not assigned to you.");
        }

        if (!STATUS_SAMPLE_COLLECTED.equals(item.getStatus())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Sample not collected.");
        }

        Sample sample = sampleRepository.findByRequestItem(item)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Sample missing"));

        sample.setStatus("SENT_TO_MACHINE");
        sample.setSentToMachineAt(LocalDateTime.now());
        sampleRepository.save(sample);

        item.setStatus(STATUS_PROCESSING);
        itemRepository.save(item);

        return toItemDto(item);
    }

    public List<ActiveTestDto> getMyActiveTests() {
        String username = SecurityContextHolder.getContext().getAuthentication().getName();
        List<DoctorLabRequestItem> activeItems = itemRepository.findActiveTestsForTechnician(username);

        return activeItems.stream().map(item -> {
            return ActiveTestDto.builder()
                    .itemId(item.getId())
                    .testName(item.getTestName())
                    .patientName(item.getRequest().getPatientName())
                    .status(item.getStatus())
                    .sampleCollected(STATUS_SAMPLE_COLLECTED.equals(item.getStatus()) || 
                                     STATUS_PROCESSING.equals(item.getStatus()) || 
                                     STATUS_COMPLETED.equals(item.getStatus()))
                    .sentToMachine(STATUS_PROCESSING.equals(item.getStatus()) || 
                                   STATUS_COMPLETED.equals(item.getStatus()))
                    .resultsEntered(STATUS_COMPLETED.equals(item.getStatus()))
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
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Not assigned to you.");
        }

        if (!STATUS_PROCESSING.equals(item.getStatus())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Not in processing state.");
        }

        // Resolve result_type from item (stored as String) or fallback to NUMERIC
        String resultType = item.getResultType() != null ? item.getResultType().toUpperCase() : "NUMERIC";

        LabResult result = new LabResult();
        result.setRequestItem(item);
        result.setSubmittedBy(username);
        result.setSubmittedAt(LocalDateTime.now());

        if (submission != null) {
            switch (resultType) {
                case "NUMERIC" -> {
                    result.setValueNumber(submission.getValueNumber());
                    result.setUnit(submission.getUnit());
                    // Auto-flag
                    if (submission.getReferenceRangeLow() != null && submission.getReferenceRangeHigh() != null
                            && submission.getValueNumber() != null) {
                        String flag;
                        if (submission.getValueNumber() < submission.getReferenceRangeLow()) flag = "LOW";
                        else if (submission.getValueNumber() > submission.getReferenceRangeHigh()) flag = "HIGH";
                        else flag = "NORMAL";
                        result.setReferenceFlags("{\"flag\":\"" + flag + "\"}");
                    }
                }
                case "MULTIPLE_NUMERIC" -> {
                    result.setResultData(submission.getPanelResultsJson());
                    // Count abnormal from JSON (count entries with flag != NORMAL)
                    String json = submission.getPanelResultsJson() != null ? submission.getPanelResultsJson() : "";
                    long abnormal = countOccurrences(json, "HIGH") + countOccurrences(json, "LOW");
                    result.setValueText(item.getTestName() + ": " + abnormal + " abnormal value" + (abnormal == 1 ? "" : "s"));
                }
                case "POSITIVE_NEGATIVE" -> {
                    result.setValueText(submission.getResultValue());
                    String posJson = String.format("{\"resultValue\":\"%s\",\"ctValue\":%s,\"comments\":\"%s\"}",
                            nvl(submission.getResultValue()),
                            submission.getCtValue() != null ? submission.getCtValue() : "null",
                            nvl(submission.getComments()));
                    result.setResultData(posJson);
                }
                case "SENSITIVITY_TABLE" -> {
                    result.setValueText(submission.getOrganism() != null ? submission.getOrganism() : "No Growth");
                    String sensJson = String.format("{\"organism\":\"%s\",\"colonyCount\":%s,\"sensitivity\":%s,\"interpretation\":\"%s\"}",
                            nvl(submission.getOrganism()),
                            submission.getColonyCount() != null ? submission.getColonyCount() : "null",
                            submission.getSensitivityJson() != null ? submission.getSensitivityJson() : "[]",
                            nvl(submission.getInterpretation()));
                    result.setResultData(sensJson);
                }
                case "TEXT", "TEXT_REPORT" -> {
                    result.setValueText(submission.getValueText());
                }
                case "STRUCTURED_TEXT" -> {
                    result.setResultData(submission.getStructuredFindingsJson());
                    result.setValueText(submission.getValueText() != null ? submission.getValueText() : item.getTestName() + ": structured findings recorded");
                }
                case "FILE" -> {
                    result.setValueText(submission.getDiagnosisSummary());
                    String fileJson = String.format("{\"diagnosisSummary\":\"%s\"}", nvl(submission.getDiagnosisSummary()));
                    result.setResultData(fileJson);
                }
                default -> {
                    result.setValueText(submission.getValueText());
                }
            }
        }

        // Handle file upload (applies to FILE type and optionally others)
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

        item.setStatus(STATUS_COMPLETED);
        item.setCompletedAt(LocalDateTime.now());
        itemRepository.save(item);

        checkAndGenerateReport(item.getRequest());
    }

    private void checkAndGenerateReport(DoctorLabRequest request) {
        boolean allCompleted = request.getItems().stream()
                .allMatch(i -> STATUS_COMPLETED.equals(i.getStatus()));

        if (allCompleted) {
            request.setStatus(STATUS_COMPLETED);
            requestRepository.save(request);

            // Build full_report_data JSON from all results in this request
            StringBuilder reportJson = new StringBuilder("[");
            for (int i = 0; i < request.getItems().size(); i++) {
                DoctorLabRequestItem ri = request.getItems().get(i);
                LabResult lr = resultRepository.findByRequestItem(ri).orElse(null);
                if (i > 0) reportJson.append(",");
                reportJson.append(String.format(
                    "{\"testName\":\"%s\",\"testCode\":\"%s\",\"resultType\":\"%s\",\"valueText\":\"%s\",\"resultData\":%s,\"submittedAt\":\"%s\",\"submittedBy\":\"%s\"}",
                    nvl(ri.getTestName()), nvl(ri.getTestCode()), nvl(ri.getResultType()),
                    lr != null ? nvl(lr.getValueText()) : "",
                    lr != null && lr.getResultData() != null ? lr.getResultData() : "null",
                    lr != null && lr.getSubmittedAt() != null ? lr.getSubmittedAt().toString() : "",
                    lr != null ? nvl(lr.getSubmittedBy()) : ""
                ));
            }
            reportJson.append("]");

            LabReport report = LabReport.builder()
                    .requestId(request.getId())
                    .patientCode(request.getPatientCode())
                    .doctorCode(request.getDoctorCode())
                    .generatedAt(LocalDateTime.now())
                    .reportSummary("Lab results for " + request.getPatientName() + " — " + request.getItems().size() + " tests completed")
                    .fullReportData(reportJson.toString())
                    .status("GENERATED")
                    .build();

            reportRepository.save(report);
        }
    }

    /** Get the result entry template for a specific test item */
    public LabResultTemplateDto getResultTemplate(Long itemId) {
        DoctorLabRequestItem item = itemRepository.findById(itemId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Test not found"));
        return templateService.getTemplate(itemId, item.getTestCode(), item.getTestName());
    }

    // ── Helpers ──────────────────────────────────────────────────────────────

    private String nvl(String s) {
        return s != null ? s.replace("\"", "'") : "";
    }

    private long countOccurrences(String text, String word) {
        if (text == null || text.isEmpty()) return 0;
        long count = 0;
        int idx = 0;
        while ((idx = text.indexOf(word, idx)) != -1) { count++; idx += word.length(); }
        return count;
    }

    public LabReport getReport(Long requestId) {
        return reportRepository.findByRequestId(requestId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Report not found."));
    }

    public LabRequestItemDto getRequestItemDetails(Long itemId) {
        DoctorLabRequestItem item = itemRepository.findById(itemId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Test not found"));
        return toItemDto(item);
    }

    private LabRequestItemDto toItemDto(DoctorLabRequestItem item) {
        LabRequestItemDto dto = new LabRequestItemDto();
        dto.setItemId(item.getId());
        dto.setRequestId(item.getRequest().getId());
        dto.setPatientId(item.getRequest().getPatientCode());
        dto.setPatientName(item.getRequest().getPatientName());

        // Fetch patient registration details
        patientRepository.findByPatientId(item.getRequest().getPatientCode()).ifPresent(p -> {
            dto.setPatientPhone(p.getMobileNumber());
            dto.setPatientAge(p.getAge());
            dto.setPatientGender(p.getGender());
        });

        dto.setDoctorName(item.getRequest().getDoctorName());
        dto.setDoctorCode(item.getRequest().getDoctorCode());
        
        // Fetch doctor profile details - attempting robust lookup
        String docCode = item.getRequest().getDoctorCode();
        if (docCode != null) {
            doctorRepository.findByDoctorId(docCode).ifPresentOrElse(doc -> {
                dto.setDoctorPhone(doc.getPhone());
                dto.setDoctorEmail(doc.getEmail());
                dto.setDoctorProfilePic(doc.getProfilePic());
                dto.setDoctorSpecialization(doc.getSpecialization());
            }, () -> {
                System.out.println("DEBUG: Doctor not found for code: " + docCode);
            });
        }

        dto.setStatus(item.getStatus());
        dto.setOrderedAt(item.getRequest().getSentToLabAt());
        dto.setStartedAt(item.getStartedAt());
        dto.setCompletedAt(item.getCompletedAt());

        dto.setDoctorName(item.getRequest().getDoctorName());
        dto.setStatus(item.getStatus());
        dto.setOrderedAt(item.getRequest().getSentToLabAt());
        dto.setBarcode(item.getBarcode());
        dto.setTestName(item.getTestName());
        dto.setTestCode(item.getTestCode());
        
        // Fetch remaining metadata from test definition
        testRepository.findByTestCodeIgnoreCase(item.getTestCode()).ifPresent(t -> {
            dto.setSampleType(t.getSampleType() != null ? t.getSampleType().name() : "BLOOD");
            dto.setResultType(t.getResultType() != null ? t.getResultType().name() : "NUMERIC");
        });

        if (item.getAssignedTo() != null) {
            userRepository.findByUsername(item.getAssignedTo())
                    .ifPresent(u -> dto.setAssignedToName(u.getFullName()));
        }

        dto.setAvailable(STATUS_SENT.equals(item.getStatus()) && item.getAssignedTo() == null);
        dto.setNotes(item.getRequest().getNotes());
        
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

    @Transactional
    public LabTechnicianDto updateCurrentlyLoggedInTechnicianProfile(LabTechnicianDto dto) {
        String username = SecurityContextHolder.getContext().getAuthentication().getName();
        LabTechnician labTech = labTechnicianRepository.findByLabTechId(username)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Technician profile not found"));
        
        // Update only the fields specified by the user requirements: phone and profile pic
        if (dto.getPhone() != null) {
            labTech.setPhone(dto.getPhone());
        }
        if (dto.getProfilePic() != null) {
            labTech.setProfilePic(dto.getProfilePic());
        }
        
        LabTechnician saved = labTechnicianRepository.save(labTech);
        return resolveProfileDto(saved);
    }

    public List<LabAvailabilityDto> getTestsForAvailability() {
        LabTechnicianDto profile = getCurrentlyLoggedInTechnicianProfile();
        String assignedLab = profile.getAssignedLab(); // e.g. "Hematology Lab"

        // Find the section that matches the assigned lab title
        AdminServiceLabNursePricingSection section = sectionRepository.findBySectionTitleIgnoreCase(assignedLab)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No pricing section found for " + assignedLab));

        return pricingRepository.findBySectionSectionKeyIgnoreCaseOrderByDisplayOrderAscIdAsc(section.getSectionKey())
                .stream()
                .map(test -> LabAvailabilityDto.builder()
                        .id(test.getId())
                        .testCode(test.getTestCode())
                        .testName(test.getItemName())
                        .status(test.getStatus())
                        .build())
                .collect(Collectors.toList());
    }

    @Transactional
    public LabAvailabilityDto toggleTestStatus(Long id) {
        AdminServiceLabPricing test = pricingRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Test not found"));

        // Security check: Ensure the technician is assigned to this lab
        LabTechnicianDto profile = getCurrentlyLoggedInTechnicianProfile();
        if (!test.getSection().getSectionTitle().equalsIgnoreCase(profile.getAssignedLab())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You are not authorized to manage tests for " + test.getSection().getSectionTitle());
        }

        String newStatus = "Active".equalsIgnoreCase(test.getStatus()) ? "Inactive" : "Active";
        test.setStatus(newStatus);
        AdminServiceLabPricing saved = pricingRepository.save(test);

        return LabAvailabilityDto.builder()
                .id(saved.getId())
                .testCode(saved.getTestCode())
                .testName(saved.getItemName())
                .status(saved.getStatus())
                .build();
    }

    private LabTechnicianDto resolveProfileDto(LabTechnician labTech) {
        LabTechnicianDto dto = new LabTechnicianDto();
        dto.setId(labTech.getId());
        dto.setName(labTech.getName());
        dto.setLabTechId(labTech.getLabTechId());
        dto.setNic(labTech.getNic());
        dto.setDob(labTech.getDob());
        dto.setPhoneCode(labTech.getPhoneCode());
        dto.setPhone(labTech.getPhone());
        dto.setEmail(labTech.getEmail());
        dto.setFullName(labTech.getName());
        dto.setPhoneNumber(labTech.getPhone());
        dto.setEmailAddress(labTech.getEmail());
        dto.setAssignedLab(labTech.getAssignedLab());
        dto.setProfilePic(labTech.getProfilePic());
        dto.setNicImage(labTech.getNicImage());
        dto.setStatus(labTech.getStatus());
        return dto;
    }
}
