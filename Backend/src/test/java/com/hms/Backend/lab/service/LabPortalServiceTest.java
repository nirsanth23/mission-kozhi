package com.hms.Backend.lab.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.hms.Backend.admin.dto.LabTechnicianDto;
import com.hms.Backend.admin.model.*;
import com.hms.Backend.admin.repository.*;
import com.hms.Backend.doctor.model.*;
import com.hms.Backend.doctor.repository.*;
import com.hms.Backend.lab.dto.*;
import com.hms.Backend.lab.model.*;
import com.hms.Backend.lab.model.enums.*;
import com.hms.Backend.lab.repository.*;
import com.hms.Backend.login.model.User;
import com.hms.Backend.login.repository.UserRepository;
import com.hms.Backend.receptionist.model.PatientRegistration;
import com.hms.Backend.receptionist.repository.PatientRegistrationRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class LabPortalServiceTest {

    @InjectMocks
    private LabPortalService labPortalService;

    @Mock private DoctorLabRequestItemRepository itemRepository;
    @Mock private DoctorLabTestRepository testRepository;
    @Mock private UserRepository userRepository;
    @Mock private PatientRegistrationRepository patientRepository;
    @Mock private SampleRepository sampleRepository;
    @Mock private LabTechnicianRepository labTechnicianRepository;
    @Mock private LabResultRepository resultRepository;
    @Mock private LabReportPdfRepository pdfRepository;
    @Mock private LabPdfGeneratorService pdfGeneratorService;
    @Mock private LabResultTemplateService templateService;
    @Mock private DoctorLabRequestRepository requestRepository;
    @Mock private DoctorRepository doctorRepository;
    @Mock private AdminServiceLabPricingRepository pricingRepository;
    @Mock private AdminServiceLabNursePricingSectionRepository sectionRepository;
    @Mock private LabInventoryService labInventoryService;
    @Mock private LabTestBillingRepository billingRepository;
    @Mock private ObjectMapper objectMapper;
    @Mock private LabEmailService labEmailService;
    @Mock private LabTechnicianNotificationRepository notificationRepository;

    @Mock private SecurityContext securityContext;
    @Mock private Authentication authentication;

    private static final String TECH_USER = "tech123";
    private static final String VALIDATOR_USER = "validator456";

    @BeforeEach
    void setUp() {
        SecurityContextHolder.setContext(securityContext);
    }

    private void mockLoggedInUser(String username) {
        when(securityContext.getAuthentication()).thenReturn(authentication);
        when(authentication.getName()).thenReturn(username);
    }

    private LabTechnician createMockTechnician(String username, String labName) {
        LabTechnician tech = new LabTechnician();
        tech.setLabTechId(username);
        tech.setName("Tech Name");
        tech.setAssignedLab(labName);
        return tech;
    }

    @Test
    void testGetCurrentlyLoggedInTechnicianProfile_Success() {
        mockLoggedInUser(TECH_USER);
        LabTechnician tech = createMockTechnician(TECH_USER, "Microbiology Lab");
        when(labTechnicianRepository.findByLabTechId(TECH_USER)).thenReturn(Optional.of(tech));

        LabTechnicianDto profile = labPortalService.getCurrentlyLoggedInTechnicianProfile();

        assertNotNull(profile);
        assertEquals(TECH_USER, profile.getLabTechId());
        assertEquals("Microbiology Lab", profile.getAssignedLab());
        verify(labTechnicianRepository, times(1)).findByLabTechId(TECH_USER);
    }

    @Test
    void testGetCurrentlyLoggedInTechnicianProfile_NotFound() {
        mockLoggedInUser(TECH_USER);
        when(labTechnicianRepository.findByLabTechId(TECH_USER)).thenReturn(Optional.empty());

        ResponseStatusException ex = assertThrows(ResponseStatusException.class, () -> {
            labPortalService.getCurrentlyLoggedInTechnicianProfile();
        });

        assertEquals(HttpStatus.NOT_FOUND, ex.getStatusCode());
        assertEquals("Technician profile not found", ex.getReason());
    }

    @Test
    void testTakeTest_Success() {
        mockLoggedInUser(TECH_USER);
        LabTechnician tech = createMockTechnician(TECH_USER, "Microbiology Lab");
        when(labTechnicianRepository.findByLabTechId(TECH_USER)).thenReturn(Optional.of(tech));

        DoctorLabRequest request = new DoctorLabRequest();
        request.setId(10L);
        request.setPatientCode("P100");
        request.setPatientName("Alice Smith");

        DoctorLabRequestItem item = new DoctorLabRequestItem();
        item.setId(1L);
        item.setTestCode("MCB001");
        item.setTestName("Urine Culture");
        item.setStatus("SENT_TO_LAB");
        item.setRequest(request);

        DoctorLabTest test = new DoctorLabTest();
        test.setTestCode("MCB001");
        test.setLabCategory(LabCategory.MICROBIOLOGY);
        test.setSampleType(SampleType.URINE);

        when(itemRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(item));
        when(testRepository.findByTestCodeIgnoreCase("MCB001")).thenReturn(Optional.of(test));

        LabRequestItemDto result = labPortalService.takeTest(1L);

        assertNotNull(result);
        assertEquals("IN_PROGRESS", item.getStatus());
        assertEquals(TECH_USER, item.getAssignedTo());
        assertNotNull(item.getBarcode());
        verify(sampleRepository, times(1)).save(any(Sample.class));
        verify(itemRepository, times(2)).save(item); // One save inside takeTest before sample, and one after adding barcode
    }

    @Test
    void testTakeTest_CategoryMismatch_ThrowsForbidden() {
        mockLoggedInUser(TECH_USER);
        LabTechnician tech = createMockTechnician(TECH_USER, "Microbiology Lab");
        when(labTechnicianRepository.findByLabTechId(TECH_USER)).thenReturn(Optional.of(tech));

        DoctorLabRequest request = new DoctorLabRequest();
        request.setPatientCode("P100");

        DoctorLabRequestItem item = new DoctorLabRequestItem();
        item.setId(1L);
        item.setTestCode("BIO001");
        item.setStatus("SENT_TO_LAB");
        item.setRequest(request);

        DoctorLabTest test = new DoctorLabTest();
        test.setTestCode("BIO001");
        test.setLabCategory(LabCategory.BIOCHEMISTRY); // Category mismatch: BIOCHEMISTRY vs MICROBIOLOGY

        when(itemRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(item));
        when(testRepository.findByTestCodeIgnoreCase("BIO001")).thenReturn(Optional.of(test));

        ResponseStatusException ex = assertThrows(ResponseStatusException.class, () -> {
            labPortalService.takeTest(1L);
        });

        assertEquals(HttpStatus.FORBIDDEN, ex.getStatusCode());
        assertTrue(ex.getReason().contains("This test belongs to BIOCHEMISTRY lab"));
    }

    @Test
    void testTakeTest_AlreadyTaken_ThrowsConflict() {
        mockLoggedInUser(TECH_USER);
        LabTechnician tech = createMockTechnician(TECH_USER, "Microbiology Lab");
        when(labTechnicianRepository.findByLabTechId(TECH_USER)).thenReturn(Optional.of(tech));

        DoctorLabRequest request = new DoctorLabRequest();
        request.setPatientCode("P100");

        DoctorLabRequestItem item = new DoctorLabRequestItem();
        item.setId(1L);
        item.setTestCode("MCB001");
        item.setStatus("IN_PROGRESS"); // Not SENT_TO_LAB
        item.setAssignedTo("anotherTech");
        item.setRequest(request);

        DoctorLabTest test = new DoctorLabTest();
        test.setTestCode("MCB001");
        test.setLabCategory(LabCategory.MICROBIOLOGY);

        when(itemRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(item));
        when(testRepository.findByTestCodeIgnoreCase("MCB001")).thenReturn(Optional.of(test));

        ResponseStatusException ex = assertThrows(ResponseStatusException.class, () -> {
            labPortalService.takeTest(1L);
        });

        assertEquals(HttpStatus.CONFLICT, ex.getStatusCode());
        assertEquals("This test has already been taken or processed.", ex.getReason());
    }

    @Test
    void testCollectSample_Success() {
        mockLoggedInUser(TECH_USER);

        DoctorLabRequest request = new DoctorLabRequest();
        request.setPatientCode("P100");

        DoctorLabRequestItem item = new DoctorLabRequestItem();
        item.setId(1L);
        item.setStatus("IN_PROGRESS");
        item.setAssignedTo(TECH_USER);
        item.setRequest(request);

        Sample sample = new Sample();
        sample.setRequestItem(item);
        sample.setStatus("PENDING");

        when(itemRepository.findById(1L)).thenReturn(Optional.of(item));
        when(sampleRepository.findByRequestItem(item)).thenReturn(Optional.of(sample));

        LabRequestItemDto result = labPortalService.collectSample(1L);

        assertNotNull(result);
        assertEquals("SAMPLE_COLLECTED", item.getStatus());
        assertEquals("COLLECTED", item.getSampleStatus());
        assertEquals("COLLECTED", sample.getStatus());
        assertNotNull(sample.getCollectedAt());
        verify(sampleRepository, times(1)).save(sample);
        verify(itemRepository, times(1)).save(item);
    }

    @Test
    void testCollectSample_NotAssignedToUser_ThrowsForbidden() {
        mockLoggedInUser(TECH_USER);

        DoctorLabRequestItem item = new DoctorLabRequestItem();
        item.setId(1L);
        item.setStatus("IN_PROGRESS");
        item.setAssignedTo("differentTech"); // Assigned to someone else

        when(itemRepository.findById(1L)).thenReturn(Optional.of(item));

        ResponseStatusException ex = assertThrows(ResponseStatusException.class, () -> {
            labPortalService.collectSample(1L);
        });

        assertEquals(HttpStatus.FORBIDDEN, ex.getStatusCode());
        assertEquals("This test is assigned to another technician.", ex.getReason());
    }

    @Test
    void testCollectSample_InvalidStatusTransition_ThrowsBadRequest() {
        mockLoggedInUser(TECH_USER);

        DoctorLabRequestItem item = new DoctorLabRequestItem();
        item.setId(1L);
        item.setStatus("SENT_TO_LAB"); // Invalid status, must be IN_PROGRESS
        item.setAssignedTo(TECH_USER);

        when(itemRepository.findById(1L)).thenReturn(Optional.of(item));

        ResponseStatusException ex = assertThrows(ResponseStatusException.class, () -> {
            labPortalService.collectSample(1L);
        });

        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatusCode());
        assertEquals("Invalid status transition.", ex.getReason());
    }

    @Test
    void testSendToMachine_Success() {
        mockLoggedInUser(TECH_USER);

        DoctorLabRequest request = new DoctorLabRequest();
        request.setPatientCode("P100");

        DoctorLabRequestItem item = new DoctorLabRequestItem();
        item.setId(1L);
        item.setStatus("SAMPLE_COLLECTED");
        item.setAssignedTo(TECH_USER);
        item.setRequest(request);

        Sample sample = new Sample();
        sample.setRequestItem(item);
        sample.setStatus("COLLECTED");

        when(itemRepository.findById(1L)).thenReturn(Optional.of(item));
        when(sampleRepository.findByRequestItem(item)).thenReturn(Optional.of(sample));

        LabRequestItemDto result = labPortalService.sendToMachine(1L);

        assertNotNull(result);
        assertEquals("PROCESSING", item.getStatus());
        assertEquals("SENT_TO_MACHINE", sample.getStatus());
        assertNotNull(sample.getSentToMachineAt());
        verify(sampleRepository, times(1)).save(sample);
        verify(itemRepository, times(1)).save(item);
    }

    @Test
    void testSubmitResult_Success() {
        mockLoggedInUser(TECH_USER);
        LabTechnician tech = createMockTechnician(TECH_USER, "Microbiology Lab");
        when(labTechnicianRepository.findByLabTechId(TECH_USER)).thenReturn(Optional.of(tech));

        DoctorLabRequest request = new DoctorLabRequest();
        request.setPatientCode("P100");
        request.setPatientName("Alice Smith");
        request.setDoctorName("Dr. House");

        DoctorLabRequestItem item = new DoctorLabRequestItem();
        item.setId(1L);
        item.setStatus("PROCESSING");
        item.setAssignedTo(TECH_USER);
        item.setTestCode("MCB001");
        item.setTestName("Urine Culture");
        item.setRequest(request);

        LabResultSubmissionDto submission = new LabResultSubmissionDto();
        submission.setValueNumber(5.4);
        submission.setUnit("mg/dL");
        submission.setValueText("Normal");
        submission.setOverallComments("No growth detected");

        AdminServiceLabPricing pricing = new AdminServiceLabPricing();
        pricing.setTestCode("MCB001");
        pricing.setCharge(BigDecimal.valueOf(150.00));

        when(itemRepository.findById(1L)).thenReturn(Optional.of(item));
        when(resultRepository.findByRequestItemId(1L)).thenReturn(Optional.empty());
        when(pricingRepository.findByTestCodeIgnoreCase("MCB001")).thenReturn(Optional.of(pricing));
        when(billingRepository.findByRequestId(1L)).thenReturn(Optional.empty());

        LabResultSubmissionResponseDto response = labPortalService.submitResult(1L, submission, null);

        assertNotNull(response);
        assertEquals("Result submitted for validation", response.getMessage());
        verify(resultRepository, times(1)).save(any(LabResult.class));
        verify(billingRepository, times(1)).save(any(LabTestBilling.class));
        verify(labInventoryService, times(1)).autoDeductForCompletedTest("MCB001", 1L, TECH_USER);
    }

    @Test
    void testSubmitResult_Idempotency() {
        mockLoggedInUser(TECH_USER);

        DoctorLabRequest request = new DoctorLabRequest();
        request.setPatientCode("P100");
        request.setPatientName("Alice Smith");
        request.setDoctorName("Dr. House");

        DoctorLabRequestItem item = new DoctorLabRequestItem();
        item.setId(1L);
        item.setStatus("PROCESSING");
        item.setAssignedTo(TECH_USER);
        item.setTestCode("MCB001");
        item.setTestName("Urine Culture");
        item.setRequest(request);

        LabResultSubmissionDto submission = new LabResultSubmissionDto();
        submission.setValueNumber(5.4);
        submission.setUnit("mg/dL");
        submission.setValueText("Normal");

        AdminServiceLabPricing pricing = new AdminServiceLabPricing();
        pricing.setTestCode("MCB001");
        pricing.setCharge(BigDecimal.valueOf(150.00));

        LabTestBilling existingBilling = new LabTestBilling();
        existingBilling.setId(10L);
        existingBilling.setAmount(BigDecimal.valueOf(150.00));
        existingBilling.setStatus("PENDING");

        LabResult existingResult = new LabResult();
        existingResult.setId(5L);
        existingResult.setRequestItem(item);
        existingResult.setResultStatus(LabResultStatus.PENDING_VALIDATION);

        when(itemRepository.findById(1L)).thenReturn(Optional.of(item));
        when(resultRepository.findByRequestItemId(1L)).thenReturn(Optional.of(existingResult));
        when(pricingRepository.findByTestCodeIgnoreCase("MCB001")).thenReturn(Optional.of(pricing));
        when(billingRepository.findByRequestId(1L)).thenReturn(Optional.of(existingBilling));

        LabResultSubmissionResponseDto response = labPortalService.submitResult(1L, submission, null);

        assertNotNull(response);
        assertEquals("Result submitted for validation", response.getMessage());
        verify(resultRepository, times(1)).save(existingResult);
        verify(billingRepository, times(1)).save(existingBilling);
        verify(labInventoryService, times(1)).autoDeductForCompletedTest("MCB001", 1L, TECH_USER);
    }

    @Test
    void testSaveDraft_Success() {
        mockLoggedInUser(TECH_USER);

        DoctorLabRequestItem item = new DoctorLabRequestItem();
        item.setId(1L);
        item.setStatus("PROCESSING");
        item.setAssignedTo(TECH_USER);

        LabResultSubmissionDto submission = new LabResultSubmissionDto();
        submission.setValueNumber(12.3);
        submission.setUnit("g/dL");

        when(itemRepository.findById(1L)).thenReturn(Optional.of(item));
        when(resultRepository.findByRequestItemId(1L)).thenReturn(Optional.empty());

        LabResultSubmissionResponseDto response = labPortalService.saveDraft(1L, submission, null);

        assertNotNull(response);
        assertEquals("Draft saved successfully", response.getMessage());
        verify(resultRepository, times(1)).save(argThat(result -> 
            result.getResultStatus() == LabResultStatus.DRAFT && 
            result.getValueNumber() == 12.3 && 
            "g/dL".equals(result.getUnit())
        ));
    }

    @Test
    void testValidateAndRelease_Success() throws Exception {
        mockLoggedInUser(VALIDATOR_USER);

        DoctorLabRequest request = new DoctorLabRequest();
        request.setId(10L);
        request.setPatientCode("P100");
        request.setPatientName("Alice Smith");
        request.setDoctorCode("D500");
        request.setDoctorName("Dr. House");

        DoctorLabRequestItem item = new DoctorLabRequestItem();
        item.setId(1L);
        item.setStatus("PROCESSING");
        item.setAssignedTo(TECH_USER);
        item.setTestCode("MCB001");
        item.setTestName("Urine Culture");
        item.setRequest(request);

        LabResult result = new LabResult();
        result.setRequestItem(item);
        result.setSubmittedBy(TECH_USER); // Peer validation rule: validator (VALIDATOR_USER) is different from submitter (TECH_USER)
        result.setResultStatus(LabResultStatus.PENDING_VALIDATION);
        result.setValueNumber(5.4);
        result.setUnit("mg/dL");

        User validatorUser = new User();
        validatorUser.setUsername(VALIDATOR_USER);
        validatorUser.setFullName("Dr. Robert Validator");

        PatientRegistration patient = new PatientRegistration();
        patient.setPatientId("P100");
        patient.setEmail("alice@example.com");

        DoctorLabTest test = new DoctorLabTest();
        test.setTestCode("MCB001");
        test.setLabCategory(LabCategory.MICROBIOLOGY);
        test.setSampleType(SampleType.URINE);
        test.setResultType(ResultType.NUMERIC);

        when(itemRepository.findById(1L)).thenReturn(Optional.of(item));
        when(resultRepository.findByRequestItemId(1L)).thenReturn(Optional.of(result));
        when(userRepository.findByUsername(VALIDATOR_USER)).thenReturn(Optional.of(validatorUser));
        when(testRepository.findByTestCodeIgnoreCase("MCB001")).thenReturn(Optional.of(test));
        when(patientRepository.findByPatientId("P100")).thenReturn(Optional.of(patient));
        when(pdfGeneratorService.generateAndSave(any(LabPdfReportData.class))).thenReturn("/uploads/lab-reports/report_1.pdf");
        when(pdfRepository.save(any(LabReportPdf.class))).thenAnswer(invocation -> invocation.getArgument(0));

        LabResultSubmissionResponseDto response = labPortalService.validateAndRelease(1L, "Looks accurate.");

        assertNotNull(response);
        assertEquals("Result validated and released successfully", response.getMessage());
        assertEquals("COMPLETED", item.getStatus());
        assertEquals(LabResultStatus.RELEASED, result.getResultStatus());
        assertEquals(VALIDATOR_USER, result.getValidatedBy());
        verify(resultRepository, times(1)).save(result);
        verify(itemRepository, times(1)).save(item);
        verify(pdfGeneratorService, times(1)).generateAndSave(any(LabPdfReportData.class));
        verify(pdfRepository, times(1)).save(any(LabReportPdf.class));
        verify(labEmailService, times(1)).sendLabReportToPatient(eq("alice@example.com"), eq("Alice Smith"), eq("Urine Culture"), anyString());
    }

    @Test
    void testValidateAndRelease_SelfValidation_ThrowsBadRequest() {
        mockLoggedInUser(TECH_USER); // Validator is same as submitter (TECH_USER)

        DoctorLabRequestItem item = new DoctorLabRequestItem();
        item.setId(1L);

        LabResult result = new LabResult();
        result.setSubmittedBy(TECH_USER); // Self-validation
        result.setResultStatus(LabResultStatus.PENDING_VALIDATION);

        when(itemRepository.findById(1L)).thenReturn(Optional.of(item));
        when(resultRepository.findByRequestItemId(1L)).thenReturn(Optional.of(result));

        ResponseStatusException ex = assertThrows(ResponseStatusException.class, () -> {
            labPortalService.validateAndRelease(1L, "Notes");
        });

        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatusCode());
        assertEquals("You cannot validate your own result", ex.getReason());
    }

    @Test
    void testReturnForCorrection_Success() {
        mockLoggedInUser(VALIDATOR_USER);

        DoctorLabRequest request = new DoctorLabRequest();
        request.setPatientName("Alice Smith");

        DoctorLabRequestItem item = new DoctorLabRequestItem();
        item.setId(1L);
        item.setTestName("Urine Culture");
        item.setStatus("PROCESSING");
        item.setRequest(request);

        LabResult result = new LabResult();
        result.setRequestItem(item);
        result.setSubmittedBy(TECH_USER);
        result.setResultStatus(LabResultStatus.PENDING_VALIDATION);

        when(resultRepository.findByRequestItemId(1L)).thenReturn(Optional.of(result));

        LabResultSubmissionResponseDto response = labPortalService.returnForCorrection(1L, "Re-run analysis");

        assertNotNull(response);
        assertEquals("Result returned for correction", response.getMessage());
        assertEquals(LabResultStatus.DRAFT, result.getResultStatus());
        assertEquals("Re-run analysis", result.getValidationNotes());
        assertEquals("PROCESSING", item.getStatus());
        verify(resultRepository, times(1)).save(result);
        verify(itemRepository, times(1)).save(item);
        verify(notificationRepository, times(1)).save(any(LabTechnicianNotification.class));
    }
}
