package com.hms.Backend.lab.service;

import com.hms.Backend.admin.dto.LabTechnicianDto;
import com.hms.Backend.admin.model.*;
import com.hms.Backend.admin.repository.*;
import com.hms.Backend.doctor.dto.DoctorLabRequestItemDto;
import com.hms.Backend.doctor.model.*;
import com.hms.Backend.doctor.repository.*;
import com.hms.Backend.lab.dto.*;
import com.hms.Backend.lab.model.*;
import com.hms.Backend.lab.model.enums.*;
import com.hms.Backend.lab.repository.*;
import com.hms.Backend.login.repository.UserRepository;
import com.hms.Backend.receptionist.repository.PatientRegistrationRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.core.type.TypeReference;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.math.BigDecimal;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.LocalDateTime;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class LabPortalService {

    private final DoctorLabRequestItemRepository itemRepository;
    private final DoctorLabTestRepository testRepository;
    private final UserRepository userRepository;
    private final PatientRegistrationRepository patientRepository;
    private final SampleRepository sampleRepository;
    private final LabTechnicianRepository labTechnicianRepository;
    private final LabResultRepository resultRepository;
    private final LabReportPdfRepository pdfRepository;
    private final LabPdfGeneratorService pdfGeneratorService;
    private final LabResultTemplateService templateService;
    private final DoctorLabRequestRepository requestRepository;
    private final DoctorRepository doctorRepository;
    private final AdminServiceLabPricingRepository pricingRepository;
    private final AdminServiceLabNursePricingSectionRepository sectionRepository;
    private final LabInventoryService labInventoryService;
    private final LabTestBillingRepository billingRepository;
    private final ObjectMapper objectMapper;

    @Value("${app.upload.dir:uploads/lab}")
    private String uploadDir;

    // Constants for consistency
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
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "This test belongs to " + test.getLabCategory() + " lab.");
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

    private void populateWeeklyVolume(LabDashboardResponseDto.LabDashboardResponseDtoBuilder builder, LabCategory category) {
        LocalDate today = LocalDate.now();
        LocalDate startOfCurrentWeek = today.with(java.time.temporal.TemporalAdjusters.previousOrSame(java.time.DayOfWeek.MONDAY));
        LocalDateTime startOfWeekTime = startOfCurrentWeek.atStartOfDay();

        LocalDate startOfLastWeek = startOfCurrentWeek.minusWeeks(1);
        LocalDateTime startOfLastWeekTime = startOfLastWeek.atStartOfDay();
        LocalDateTime endOfLastWeekTime = startOfWeekTime.minusNanos(1);

        List<LocalDateTime> currentWeekCompletions;
        List<LocalDateTime> lastWeekCompletions;

        if (category == null) {
            // Admin role, global stats
            currentWeekCompletions = itemRepository.findCompletedAtByCompletedAtAfter(startOfWeekTime);
            lastWeekCompletions = itemRepository.findCompletedAtByCompletedAtBetween(startOfLastWeekTime, endOfLastWeekTime);
        } else {
            // Technician role, category specific stats
            currentWeekCompletions = itemRepository.findCompletedAtByLabCategoryAndCompletedAtAfter(category, startOfWeekTime);
            lastWeekCompletions = itemRepository.findCompletedAtByLabCategoryAndCompletedAtBetween(category, startOfLastWeekTime, endOfLastWeekTime);
        }

        // Initialize maps or lists for days
        long[] counts = new long[7]; // Monday=0, Tuesday=1, ... Sunday=6
        for (LocalDateTime dt : currentWeekCompletions) {
            if (dt != null) {
                int dayIndex = dt.getDayOfWeek().getValue() - 1; // getDayOfWeek() returns 1 (Monday) to 7 (Sunday)
                if (dayIndex >= 0 && dayIndex < 7) {
                    counts[dayIndex]++;
                }
            }
        }

        long currentTotal = currentWeekCompletions.size();
        long lastTotal = lastWeekCompletions.size();

        double percentChange = 0.0;
        if (lastTotal > 0) {
            percentChange = ((currentTotal - lastTotal) / (double) lastTotal) * 100.0;
        } else if (currentTotal > 0) {
            percentChange = 100.0;
        }

        // Find max count to calculate height percentage relative to highest volume day
        long maxCount = 0;
        for (long count : counts) {
            if (count > maxCount) {
                maxCount = count;
            }
        }

        List<DailyVolumeDto> dailyVolumes = new ArrayList<>();
        java.time.DayOfWeek todayDayOfWeek = today.getDayOfWeek();

        String[] labels = {"M", "T", "W", "T", "F", "S", "S"};
        java.time.DayOfWeek[] dayOfWeeks = java.time.DayOfWeek.values(); // Monday, Tuesday, ... Sunday

        for (int i = 0; i < 7; i++) {
            java.time.DayOfWeek dow = dayOfWeeks[i];
            long count = counts[i];
            double percentage = 0.0;
            if (maxCount > 0) {
                percentage = count == 0 ? 5.0 : ((double) count / maxCount) * 90.0 + 10.0; // scale between 10% and 100% for beautiful UI scaling
            } else {
                percentage = 5.0; // default empty state height
            }

            dailyVolumes.add(DailyVolumeDto.builder()
                    .dayName(dow.name())
                    .dayLabel(labels[i])
                    .count(count)
                    .isToday(dow == todayDayOfWeek)
                    .percentage(percentage)
                    .build());
        }

        builder.weeklyCompletedTests(currentTotal)
               .weeklyChangePercentage(percentChange)
               .dailyVolumes(dailyVolumes);
    }

    public LabDashboardResponseDto getDashboardStats() {
        var authentication = SecurityContextHolder.getContext().getAuthentication();
        String username = authentication.getName();
        boolean isAdmin = authentication.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN"));
        
        // Handle Admin role (global stats)
        if (isAdmin || "admin".equalsIgnoreCase(username)) {
            var builder = LabDashboardResponseDto.builder()
                    .pendingTests(itemRepository.countByStatus(STATUS_SENT))
                    .myInProgress(itemRepository.countByStatus(STATUS_IN_PROGRESS))
                    .mySampleCollected(itemRepository.countByStatus(STATUS_SAMPLE_COLLECTED))
                    .myProcessing(itemRepository.countByStatus(STATUS_PROCESSING))
                    .myCompleted(itemRepository.countByStatus(STATUS_COMPLETED));
            populateWeeklyVolume(builder, null);
            return builder.build();
        }

        // Handle Technician role (assigned lab stats)
        try {
            LabTechnicianDto profile = getCurrentlyLoggedInTechnicianProfile();
            LabCategory category = normalizeLabCategory(profile.getAssignedLab());

            var builder = LabDashboardResponseDto.builder()
                    .pendingTests(itemRepository.countPendingByLabCategory(category))
                    .myInProgress(itemRepository.countByAssignedToAndStatus(username, STATUS_IN_PROGRESS))
                    .mySampleCollected(itemRepository.countByAssignedToAndStatus(username, STATUS_SAMPLE_COLLECTED))
                    .myProcessing(itemRepository.countByAssignedToAndStatus(username, STATUS_PROCESSING))
                    .myCompleted(itemRepository.countByAssignedToAndStatus(username, STATUS_COMPLETED));
            populateWeeklyVolume(builder, category);
            return builder.build();
        } catch (ResponseStatusException e) {
            // If not a technician and not admin, return empty stats instead of 404
            var builder = LabDashboardResponseDto.builder()
                    .pendingTests(0L)
                    .myInProgress(0L)
                    .mySampleCollected(0L)
                    .myProcessing(0L)
                    .myCompleted(0L);
            populateWeeklyVolume(builder, null);
            return builder.build();
        }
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
            ActiveTestDto.ActiveTestDtoBuilder builder = ActiveTestDto.builder()
                    .itemId(item.getId())
                    .testName(item.getTestName())
                    .patientName(item.getRequest().getPatientName())
                    .patientId(item.getRequest().getPatientCode())
                    .doctorName(item.getRequest().getDoctorName())
                    .status(item.getStatus())
                    .sampleCollected(STATUS_SAMPLE_COLLECTED.equals(item.getStatus()) ||
                            STATUS_PROCESSING.equals(item.getStatus()) ||
                            STATUS_COMPLETED.equals(item.getStatus()))
                    .sentToMachine(STATUS_PROCESSING.equals(item.getStatus()) ||
                            STATUS_COMPLETED.equals(item.getStatus()))
                    .resultsEntered(STATUS_COMPLETED.equals(item.getStatus()))
                    .barcodeNumber(item.getBarcode())
                    .barcode(item.getBarcode())
                    .priority(item.getEmergency() != null && item.getEmergency() ? "EMERGENCY" : "NORMAL")
                    .visitType("OPD");

            // Enrich patient demographics
            patientRepository.findByPatientId(item.getRequest().getPatientCode()).ifPresent(p -> {
                builder.patientPhone(p.getMobileNumber());
                builder.patientAge(p.getAge());
                builder.patientGender(p.getGender());
            });

            // Enrich sample type + collectedAt
            testRepository.findByTestCodeIgnoreCase(item.getTestCode()).ifPresent(t -> {
                builder.sampleType(t.getSampleType() != null ? t.getSampleType().name() : null);
            });

            sampleRepository.findByRequestItem(item).ifPresent(s -> {
                builder.collectedAt(s.getCollectedAt());
                if (s.getSampleType() != null) {
                    builder.sampleType(s.getSampleType().name());
                }
            });

            return builder.build();
        }).collect(Collectors.toList());
    }


    @Transactional
    public LabResultSubmissionResponseDto submitResult(Long itemId, LabResultSubmissionDto submission,
            MultipartFile file) {
        String username = SecurityContextHolder.getContext().getAuthentication().getName();
        DoctorLabRequestItem item = itemRepository.findById(itemId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Test not found"));

        if (!username.equals(item.getAssignedTo())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Not assigned to you.");
        }

        if (!STATUS_PROCESSING.equals(item.getStatus())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Not in processing state.");
        }

        LabResult result = new LabResult();
        result.setRequestItem(item);
        result.setSubmittedBy(username);
        result.setSubmittedAt(LocalDateTime.now());

        if (submission != null) {
            result.setValueNumber(submission.getValueNumber());
            result.setUnit(submission.getUnit());
            result.setValueText(submission.getValueText());
            if (submission.getOverallComments() != null) {
                result.setOverallComments(submission.getOverallComments());
            }

            // Save specialized json data
            try {
                Map<String, Object> complexData = new HashMap<>();
                if (submission.getPanelResultsJson() != null)
                    complexData.put("panelResults", submission.getPanelResultsJson());
                if (submission.getSensitivityJson() != null)
                    complexData.put("sensitivity", submission.getSensitivityJson());
                if (submission.getStructuredFindingsJson() != null)
                    complexData.put("structuredFindings", submission.getStructuredFindingsJson());
                if (submission.getOrganism() != null)
                    complexData.put("organism", submission.getOrganism());
                if (submission.getColonyCount() != null)
                    complexData.put("colonyCount", submission.getColonyCount());
                if (submission.getInterpretation() != null)
                    complexData.put("interpretation", submission.getInterpretation());
                if (submission.getDiagnosisSummary() != null)
                    complexData.put("diagnosisSummary", submission.getDiagnosisSummary());
                if (submission.getResultValue() != null)
                    complexData.put("resultValue", submission.getResultValue());
                if (submission.getCtValue() != null)
                    complexData.put("ctValue", submission.getCtValue());

                if (!complexData.isEmpty()) {
                    result.setResultData(objectMapper.writeValueAsString(complexData));
                }
            } catch (Exception e) {
                log.error("CRITICAL: Failed to serialize microbiology result data: {}", e.getMessage());
            }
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

        item.setStatus(STATUS_COMPLETED);
        item.setCompletedAt(LocalDateTime.now());
        itemRepository.save(item);
        //Auto deduction of inventory for completed test
        try {
            labInventoryService.autoDeductForCompletedTest(
                    item.getTestCode(),
                    item.getId(),
                    username);
        } catch (Exception e) {
            log.warn("Inventory auto-deduction failed for item {}: {}", item.getId(), e.getMessage());
        }

        // Lab billing logic
        try {
            BigDecimal testAmount = BigDecimal.ZERO;
            Optional<AdminServiceLabPricing> pricingOpt = pricingRepository
                    .findByTestCodeIgnoreCase(item.getTestCode());
            if (pricingOpt.isPresent()) {
                testAmount = pricingOpt.get().getCharge();
            }

            LabTestBilling billing = LabTestBilling.builder()
                    .patientCode(item.getRequest().getPatientCode())
                    .patientName(item.getRequest().getPatientName())
                    .doctorName(item.getRequest().getDoctorName())
                    .testCode(item.getTestCode())
                    .testName(item.getTestName())
                    .labCategory(getCurrentlyLoggedInTechnicianProfile().getAssignedLab())
                    .technicianName(getCurrentlyLoggedInTechnicianProfile().getFullName())
                    .amount(testAmount)
                    .status("PENDING")
                    .billingDate(LocalDateTime.now())
                    .requestId(item.getId())
                    .build();

            billingRepository.save(billing);
            log.info("Lab billing record created for patient {} - test {} ({})",
                    item.getRequest().getPatientName(), item.getTestName(), item.getTestCode());
        } catch (Exception e) {
            log.error("Failed to create lab billing record for item {}: {}", item.getId(), e.getMessage());
        }

        String testCategory = "General";
        Optional<DoctorLabTest> testOpt = testRepository.findByTestCodeIgnoreCase(item.getTestCode());
        if (testOpt.isPresent()) {
            testCategory = testOpt.get().getLabCategory().name();
        }

        // Pdf generation logic
        String pdfUrl = null;
        Long pdfId = null;
        try {
            LabPdfReportData pdfData = buildPdfData(item, result, submission, username);
            pdfUrl = pdfGeneratorService.generateAndSave(pdfData);

            LabReportPdf pdfReport = LabReportPdf.builder()
                    .requestItemId(item.getId())
                    .requestId(item.getRequest().getId())
                    .patientCode(item.getRequest().getPatientCode())
                    .patientName(item.getRequest().getPatientName())
                    .doctorCode(item.getRequest().getDoctorCode())
                    .doctorName(item.getRequest().getDoctorName())
                    .testCode(item.getTestCode())
                    .testName(item.getTestName())
                    .labCategory(testCategory)
                    .barcode(item.getBarcode())
                    .pdfUrl(pdfUrl)
                    .generatedAt(LocalDateTime.now())
                    .generatedBy(username)
                    .status("GENERATED")
                    .build();

            LabReportPdf saved = pdfRepository.save(pdfReport);
            pdfId = saved.getId();
        } catch (Exception e) {
            // Silently handle or log properly in production if needed
        }

        return LabResultSubmissionResponseDto.builder()
                .pdfUrl(pdfUrl)
                .pdfReportId(pdfId)
                .message("Result submitted successfully")
                .build();
    }

    private LabPdfReportData buildPdfData(DoctorLabRequestItem item, LabResult result,
            LabResultSubmissionDto submission, String technician) {
        String testCategory = "General";
        String sampleType = "Unknown";

        String resultType = item.getResultType();

        Optional<DoctorLabTest> testOpt = testRepository.findByTestCodeIgnoreCase(item.getTestCode());
        if (testOpt.isPresent()) {
            testCategory = testOpt.get().getLabCategory().name();
            sampleType = testOpt.get().getSampleType().name();
            if (resultType == null) {
                resultType = testOpt.get().getResultType().name();
            }
        }

        // Detect result type from payload
        if (submission != null) {
            if (submission.getPanelResultsJson() != null && !submission.getPanelResultsJson().isBlank()) {
                resultType = "MULTIPLE_NUMERIC";
            } else if (submission.getSensitivityJson() != null && !submission.getSensitivityJson().isBlank()) {
                resultType = "SENSITIVITY_TABLE";
            } else if (submission.getStructuredFindingsJson() != null
                    && !submission.getStructuredFindingsJson().isBlank()) {
                resultType = "STRUCTURED_TEXT";
            }
        }

        LabPdfReportData.LabPdfReportDataBuilder builder = LabPdfReportData.builder()
                .patientCode(item.getRequest().getPatientCode())
                .patientName(item.getRequest().getPatientName());

        // Fetch patient details for the report
        patientRepository.findByPatientId(item.getRequest().getPatientCode()).ifPresent(p -> {
            builder.patientAge(p.getAge() != null ? String.valueOf(p.getAge()) : "N/A");
            builder.patientGender(p.getGender());
        });

        builder.doctorCode(item.getRequest().getDoctorCode())
                .doctorName(item.getRequest().getDoctorName())
                .testCode(item.getTestCode())
                .testName(item.getTestName())
                .labCategory(testCategory)
                .barcode(item.getBarcode())
                .sampleType(sampleType)
                .resultType(resultType)
                .technicianName(technician)
                .requestItemId(item.getId())
                .generatedAt(LocalDateTime.now())
                .fileUrl(result.getFileUrl())
                .overallComments(result.getOverallComments());

        if (submission != null) {
            builder.valueText(submission.getValueText())
                    .positiveNegativeResult(submission.getResultValue())
                    .ctValue(submission.getCtValue())
                    .interpretation(submission.getInterpretation())
                    .organism(submission.getOrganism())
                    .colonyCount(submission.getColonyCount() != null ? submission.getColonyCount().toString() : null)
                    .diagnosisSummary(submission.getDiagnosisSummary());

            // Handle numeric type
            if ("NUMERIC".equalsIgnoreCase(resultType)) {
                String flag = "NORMAL";
                if (submission.getValueNumber() != null && submission.getReferenceRangeLow() != null
                        && submission.getReferenceRangeHigh() != null) {
                    if (submission.getValueNumber() < submission.getReferenceRangeLow())
                        flag = "LOW";
                    else if (submission.getValueNumber() > submission.getReferenceRangeHigh())
                        flag = "HIGH";
                }
                builder.resultRows(List.of(LabPdfReportData.ResultRowData.builder()
                        .parameterName(item.getTestName())
                        .value(submission.getValueNumber() != null ? submission.getValueNumber().toString() : "")
                        .unit(submission.getUnit())
                        .refRange(submission.getReferenceRangeLow() + " - " + submission.getReferenceRangeHigh())
                        .flag(flag)
                        .build()));
            } else if ("MULTIPLE_NUMERIC".equalsIgnoreCase(resultType)) {
                builder.resultRows(parsePanelResults(submission.getPanelResultsJson()));
            } else if ("SENSITIVITY_TABLE".equalsIgnoreCase(resultType)) {
                builder.resultRows(parseSensitivity(submission.getSensitivityJson()));
            } else if ("STRUCTURED_TEXT".equalsIgnoreCase(resultType)) {
                builder.resultRows(parseStructured(submission.getStructuredFindingsJson()));
                // Extract pap smear specific data
                if (submission.getStructuredFindingsJson() != null) {
                    try {
                        ObjectMapper mapper = new ObjectMapper();
                        Map<String, Object> map = mapper.readValue(submission.getStructuredFindingsJson(),
                                new TypeReference<>() {
                                });
                        if (map.containsKey("bethesdaClass"))
                            builder.valueText(String.valueOf(map.get("bethesdaClass")));
                        if (map.containsKey("adequacy"))
                            builder.diagnosisSummary(String.valueOf(map.get("adequacy")));
                        if (map.containsKey("comments"))
                            builder.interpretation(String.valueOf(map.get("comments")));
                    } catch (Exception ignored) {
                    }
                }
            }
        }

        // Always parse pap smear text
        if ("PAP020".equalsIgnoreCase(item.getTestCode()) && submission != null
                && submission.getStructuredFindingsJson() != null) {
            try {
                ObjectMapper mapper = new ObjectMapper();
                Map<String, Object> map = mapper.readValue(submission.getStructuredFindingsJson(),
                        new TypeReference<>() {
                        });
                if (map.containsKey("bethesdaClass"))
                    builder.valueText(String.valueOf(map.get("bethesdaClass")));
                if (map.containsKey("adequacy"))
                    builder.diagnosisSummary(String.valueOf(map.get("adequacy")));
                if (map.containsKey("comments"))
                    builder.interpretation(String.valueOf(map.get("comments")));
            } catch (Exception ignored) {
            }
        }

        return builder.build();
    }

    private List<LabPdfReportData.ResultRowData> parsePanelResults(String json) {
        if (json == null || json.isBlank())
            return List.of();
        try {
            ObjectMapper mapper = new ObjectMapper();
            List<Map<String, Object>> list = mapper.readValue(json, new TypeReference<>() {
            });
            return list.stream().map(m -> LabPdfReportData.ResultRowData.builder()
                    .parameterName(String.valueOf(m.getOrDefault("parameter", m.getOrDefault("testName", ""))))
                    .value(String.valueOf(m.getOrDefault("value", "")))
                    .unit(String.valueOf(m.getOrDefault("unit", "")))
                    .refRange(m.get("refLow") + " - " + m.get("refHigh"))
                    .flag(String.valueOf(m.getOrDefault("flag", "NORMAL")))
                    .comment(m.get("comment") != null ? String.valueOf(m.get("comment")) : null)
                    .build()).toList();
        } catch (Exception e) {
            return List.of();
        }
    }

    private List<LabPdfReportData.ResultRowData> parseSensitivity(String json) {
        if (json == null || json.isBlank())
            return List.of();
        try {
            ObjectMapper mapper = new ObjectMapper();
            List<Map<String, Object>> list = mapper.readValue(json, new TypeReference<>() {
            });
            return list.stream().map(m -> {
                String rawResult = String.valueOf(m.getOrDefault("result", ""));
                String normalized = "";
                if (rawResult.toUpperCase().startsWith("S"))
                    normalized = "S";
                else if (rawResult.toUpperCase().startsWith("I"))
                    normalized = "I";
                else if (rawResult.toUpperCase().startsWith("R"))
                    normalized = "R";

                return LabPdfReportData.ResultRowData.builder()
                        .parameterName(String.valueOf(m.getOrDefault("antibiotic", "")))
                        .value(normalized)
                        .build();
            }).toList();
        } catch (Exception e) {
            return List.of();
        }
    }

    private List<LabPdfReportData.ResultRowData> parseStructured(String json) {
        if (json == null || json.isBlank())
            return List.of();
        try {
            ObjectMapper mapper = new ObjectMapper();
            Map<String, Object> map = mapper.readValue(json, new TypeReference<>() {
            });
            return map.entrySet().stream().map(e -> LabPdfReportData.ResultRowData.builder()
                    .parameterName(camelCaseToTitle(e.getKey()))
                    .value(String.valueOf(e.getValue()))
                    .build()).toList();
        } catch (Exception e) {
            return List.of();
        }
    }

    private String camelCaseToTitle(String camel) {
        if (camel == null || camel.isEmpty())
            return "";
        StringBuilder res = new StringBuilder();
        res.append(Character.toUpperCase(camel.charAt(0)));
        for (int i = 1; i < camel.length(); i++) {
            char c = camel.charAt(i);
            if (Character.isUpperCase(c))
                res.append(" ").append(c);
            else
                res.append(c);
        }
        return res.toString();
    }

    public LabRequestItemDto getRequestItemDetails(Long itemId) {
        DoctorLabRequestItem item = itemRepository.findById(itemId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Test not found"));
        return toItemDto(item);
    }

    public LabResultTemplateDto getResultTemplate(Long itemId) {
        DoctorLabRequestItem item = itemRepository.findById(itemId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Test not found"));
        return templateService.getTemplate(item.getId(), item.getTestCode(), item.getTestName());
    }

    private LabRequestItemDto toItemDto(DoctorLabRequestItem item) {
        LabRequestItemDto dto = new LabRequestItemDto();
        dto.setItemId(item.getId());
        dto.setRequestId(item.getRequest().getId());
        dto.setPatientId(item.getRequest().getPatientCode());
        dto.setPatientName(item.getRequest().getPatientName());

        // Fetch patient details
        patientRepository.findByPatientId(item.getRequest().getPatientCode()).ifPresent(p -> {
            dto.setPatientPhone(p.getMobileNumber());
            dto.setPatientAge(p.getAge());
            dto.setPatientGender(p.getGender());
        });

        dto.setDoctorName(item.getRequest().getDoctorName());
        dto.setDoctorCode(item.getRequest().getDoctorCode());

        // Fetch doctor profile
        String docCode = item.getRequest().getDoctorCode();
        if (docCode != null) {
            doctorRepository.findByDoctorId(docCode).ifPresentOrElse(doc -> {
                dto.setDoctorPhone(doc.getPhone());
                dto.setDoctorEmail(doc.getEmail());
                dto.setDoctorProfilePic(doc.getProfilePic());
                dto.setDoctorSpecialization(doc.getSpecialization());
            }, () -> {
                log.debug("Doctor not found for code: {}", docCode);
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

        // Fetch test metadata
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
        if (raw == null)
            return LabCategory.MICROBIOLOGY;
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

        // Update phone and pic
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
        String assignedLab = getCurrentlyLoggedInTechnicianProfile().getAssignedLab();
        LabCategory category = normalizeLabCategory(assignedLab);

        try {
            // Primary source pricing
            Optional<AdminServiceLabNursePricingSection> sectionOpt = sectionRepository
                    .findBySectionTitleIgnoreCase(assignedLab);
            if (sectionOpt.isPresent()) {
                List<AdminServiceLabPricing> pricingTests = pricingRepository
                        .findBySectionSectionKeyIgnoreCaseOrderByDisplayOrderAscIdAsc(sectionOpt.get().getSectionKey());
                if (!pricingTests.isEmpty()) {
                    return pricingTests.stream()
                            .map(test -> LabAvailabilityDto.builder()
                                    .id(test.getId())
                                    .testCode(test.getTestCode())
                                    .testName(test.getItemName())
                                    .status(test.getStatus())
                                    .build())
                            .collect(Collectors.toList());
                }
            }
        } catch (Exception e) {
            log.error("Error fetching pricing section for {}: {}", assignedLab, e.getMessage());
        }

        // Fallback master tests
        log.info("Using master lab tests fallback for {}", assignedLab);
        return testRepository.findByActiveTrueAndLabCategoryOrderByTestCodeAsc(category).stream()
                .map(t -> LabAvailabilityDto.builder()
                        .id(t.getId())
                        .testCode(t.getTestCode())
                        .testName(t.getTestName())
                        .status("Active")
                        .build())
                .collect(Collectors.toList());
    }

    @Transactional
    public LabAvailabilityDto toggleTestStatus(Long id) {
        AdminServiceLabPricing test = pricingRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Test not found"));

        // Security check for lab
        LabTechnicianDto profile = getCurrentlyLoggedInTechnicianProfile();
        if (!test.getSection().getSectionTitle().equalsIgnoreCase(profile.getAssignedLab())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "You are not authorized to manage tests for " + test.getSection().getSectionTitle());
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

    public List<LabReportPdf> getMyReports(String patientCode, String fromDate, String toDate, String testName) {
        LabTechnicianDto profile = getCurrentlyLoggedInTechnicianProfile();
        String labCategory = normalizeLabCategory(profile.getAssignedLab()).name();

        LocalDateTime start = (fromDate == null || fromDate.isBlank())
                ? LocalDateTime.of(1970, 1, 1, 0, 0)
                : LocalDate.parse(fromDate).atStartOfDay();

        LocalDateTime end = (toDate == null || toDate.isBlank())
                ? LocalDateTime.now().plusYears(100)
                : LocalDate.parse(toDate).atTime(LocalTime.MAX);

        try {
            log.info("Fetching reports for lab: {}, patient: {}, testName: {}, from: {}, to: {}",
                    labCategory, patientCode, testName, start, end);

            return pdfRepository.findFilteredReports(
                    labCategory,
                    (patientCode == null || patientCode.isBlank()) ? null : patientCode,
                    (testName == null || testName.isBlank() || "All Tests".equalsIgnoreCase(testName)) ? null
                            : testName,
                    start,
                    end);
        } catch (Exception e) {
            log.error("Error in getMyReports: ", e);
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR,
                    "Database query failed: " + e.getMessage());
        }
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

    /**
     * Returns previous test results for a given patient + test code.
     * Powers the "Previous Test History" panel in the Result Entry UI.
     * Results are ordered most-recent first, capped at 10 records.
     */
    public List<LabTestHistoryDto> getTestHistory(String patientCode, String testCode) {
        List<LabResult> results = resultRepository.findHistoryByPatientCodeAndTestCode(patientCode, testCode);
        return results.stream().limit(10).map(r -> {
            DoctorLabRequestItem item = r.getRequestItem();
            LabTestHistoryDto.LabTestHistoryDtoBuilder builder = LabTestHistoryDto.builder()
                    .itemId(item.getId())
                    .requestId(item.getRequest().getId())
                    .orderId("ORD-" + item.getId())
                    .testName(item.getTestName())
                    .testCode(item.getTestCode())
                    .resultStatus("COMPLETED")
                    .submittedAt(r.getSubmittedAt())
                    .orderedAt(item.getRequest().getSentToLabAt())
                    .technicianName(r.getSubmittedBy());

            // Attach PDF url if exists
            pdfRepository.findByRequestItemId(item.getId()).ifPresent(p -> builder.pdfUrl(p.getPdfUrl()));

            // Populate result values based on type
            try {
                if (r.getValueNumber() != null) {
                    // NUMERIC
                    builder.valueNumber(r.getValueNumber())
                           .unit(r.getUnit());
                } else if (r.getResultData() != null) {
                    Map<String, Object> data = objectMapper.readValue(r.getResultData(), new TypeReference<>() {});
                    // MULTIPLE_NUMERIC
                    if (data.containsKey("panelResults")) {
                        String panelJson = String.valueOf(data.get("panelResults"));
                        List<LabPdfReportData.ResultRowData> rows = parsePanelResults(panelJson);
                        builder.parameters(rows.stream().map(row ->
                            LabTestHistoryDto.HistoryParameterRow.builder()
                                .parameter(row.getParameterName())
                                .value(row.getValue())
                                .unit(row.getUnit())
                                .flag(row.getFlag())
                                .build()
                        ).collect(Collectors.toList()));
                    }
                    // POSITIVE_NEGATIVE and others
                    if (data.containsKey("resultValue")) {
                        builder.resultValue(String.valueOf(data.get("resultValue")));
                    } else if (data.containsKey("organism")) {
                        String org = String.valueOf(data.get("organism"));
                        if (data.containsKey("colonyCount")) {
                            org += " (" + data.get("colonyCount") + ")";
                        }
                        builder.resultValue(org);
                    } else if (data.containsKey("diagnosisSummary")) {
                        builder.resultValue(String.valueOf(data.get("diagnosisSummary")));
                    } else if (data.containsKey("interpretation")) {
                        builder.resultValue(String.valueOf(data.get("interpretation")));
                    }
                } else if (r.getValueText() != null) {
                    builder.resultValue(r.getValueText());
                }
            } catch (Exception e) {
                log.debug("Could not parse result data for history item {}: {}", item.getId(), e.getMessage());
            }

            return builder.build();
        }).collect(Collectors.toList());
    }
}

