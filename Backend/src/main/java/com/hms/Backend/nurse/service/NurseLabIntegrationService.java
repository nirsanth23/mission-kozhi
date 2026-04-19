package com.hms.Backend.nurse.service;

import com.hms.Backend.nurse.dto.NurseLabRequestDto;
import com.hms.Backend.nurse.dto.NurseLabResultDto;
import com.hms.Backend.nurse.model.NurseLabRequest;
import com.hms.Backend.nurse.model.NurseLabResult;
import com.hms.Backend.nurse.repository.NurseLabRequestRepository;
import com.hms.Backend.nurse.repository.NurseLabResultRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
public class NurseLabIntegrationService {
    
    private final NurseLabRequestRepository labRequestRepository;
    private final NurseLabResultRepository labResultRepository;
    
    // ═══════════════════════════════════════════
    //  LAB REQUEST MANAGEMENT
    // ═══════════════════════════════════════════
    
    /**
     * Request a lab test for a patient
     */
    public NurseLabRequestDto requestLabTest(NurseLabRequestDto dto) {
        NurseLabRequest request = new NurseLabRequest();
        request.setPatientId(dto.getPatientId());
        request.setRequestedByNurseId(dto.getRequestedByNurseId());
        request.setDoctorId(dto.getDoctorId());
        request.setTestName(dto.getTestName());
        request.setTestDescription(dto.getTestDescription());
        request.setClinicalIndication(dto.getClinicalIndication());
        request.setUrgency(dto.getUrgency() != null ? dto.getUrgency() : "Normal");
        request.setStatus("Pending");
        request.setRequestedAt(LocalDateTime.now());
        request.setNotes(dto.getNotes());
        
        NurseLabRequest saved = labRequestRepository.save(request);
        return convertRequestToDto(saved);
    }
    
    /**
     * Get all lab requests for a patient
     */
    public List<NurseLabRequestDto> getLabRequestsByPatient(String patientId) {
        return labRequestRepository.findByPatientIdOrderByRequestedAtDesc(patientId)
            .stream()
            .map(this::convertRequestToDto)
            .collect(Collectors.toList());
    }
    
    /**
     * Get all pending lab requests
     */
    public List<NurseLabRequestDto> getPendingLabRequests() {
        return labRequestRepository.findByStatusOrderByRequestedAtDesc("Pending")
            .stream()
            .map(this::convertRequestToDto)
            .collect(Collectors.toList());
    }
    
    /**
     * Get pending lab requests for a patient
     */
    public List<NurseLabRequestDto> getPendingLabRequestsByPatient(String patientId) {
        return labRequestRepository.findByPatientAndStatus(patientId, "Pending")
            .stream()
            .map(this::convertRequestToDto)
            .collect(Collectors.toList());
    }
    
    /**
     * Get urgent lab requests
     */
    public List<NurseLabRequestDto> getUrgentLabRequests() {
        return labRequestRepository.findByUrgency("Urgent")
            .stream()
            .map(this::convertRequestToDto)
            .collect(Collectors.toList());
    }
    
    /**
     * Cancel lab request
     */
    public NurseLabRequestDto cancelLabRequest(Integer labRequestId) {
        NurseLabRequest request = labRequestRepository.findById(labRequestId)
            .orElseThrow(() -> new RuntimeException("Lab request not found"));
        
        request.setStatus("Cancelled");
        request.setUpdatedAt(LocalDateTime.now());
        
        NurseLabRequest updated = labRequestRepository.save(request);
        return convertRequestToDto(updated);
    }
    
    // ═══════════════════════════════════════════
    //  LAB RESULT MANAGEMENT
    // ═══════════════════════════════════════════
    
    /**
     * Get all lab results for a patient
     */
    public List<NurseLabResultDto> getLabResultsByPatient(String patientId) {
        return labResultRepository.findByPatientIdOrderByResultDateDesc(patientId)
            .stream()
            .map(this::convertResultToDto)
            .collect(Collectors.toList());
    }
    
    /**
     * Get abnormal lab results for a patient
     */
    public List<NurseLabResultDto> getAbnormalLabResults(String patientId) {
        return labResultRepository.findByPatientAndResultStatus(patientId, "Abnormal")
            .stream()
            .map(this::convertResultToDto)
            .collect(Collectors.toList());
    }
    
    /**
     * Get critical lab results for a patient
     */
    public List<NurseLabResultDto> getCriticalLabResults(String patientId) {
        return labResultRepository.findByPatientAndResultStatus(patientId, "Critical")
            .stream()
            .map(this::convertResultToDto)
            .collect(Collectors.toList());
    }
    
    /**
     * Get results for a specific lab request
     */
    public List<NurseLabResultDto> getLabResultsByRequest(Integer labRequestId) {
        return labResultRepository.findByLabRequestIdOrderByResultDateDesc(labRequestId)
            .stream()
            .map(this::convertResultToDto)
            .collect(Collectors.toList());
    }
    
    /**
     * Get test history for a patient
     */
    public List<NurseLabResultDto> getTestHistory(String patientId, String testName) {
        return labResultRepository.findByTestNameAndPatient(testName, patientId)
            .stream()
            .map(this::convertResultToDto)
            .collect(Collectors.toList());
    }
    
    /**
     * Mark lab request as completed (called by lab tech)
     */
    public NurseLabRequestDto completeLabRequest(Integer labRequestId) {
        NurseLabRequest request = labRequestRepository.findById(labRequestId)
            .orElseThrow(() -> new RuntimeException("Lab request not found"));
        
        request.setStatus("Completed");
        request.setCompletedAt(LocalDateTime.now());
        request.setUpdatedAt(LocalDateTime.now());
        
        NurseLabRequest updated = labRequestRepository.save(request);
        return convertRequestToDto(updated);
    }
    
    // ═══════════════════════════════════════════
    //  CONVERSION METHODS
    // ═══════════════════════════════════════════
    
    private NurseLabRequestDto convertRequestToDto(NurseLabRequest request) {
        NurseLabRequestDto dto = new NurseLabRequestDto();
        dto.setLabRequestId(request.getLabRequestId());
        dto.setPatientId(request.getPatientId());
        dto.setRequestedByNurseId(request.getRequestedByNurseId());
        dto.setDoctorId(request.getDoctorId());
        dto.setTestName(request.getTestName());
        dto.setTestDescription(request.getTestDescription());
        dto.setClinicalIndication(request.getClinicalIndication());
        dto.setUrgency(request.getUrgency());
        dto.setStatus(request.getStatus());
        dto.setRequestedAt(request.getRequestedAt());
        dto.setApprovedAt(request.getApprovedAt());
        dto.setCompletedAt(request.getCompletedAt());
        dto.setNotes(request.getNotes());
        dto.setUpdatedAt(request.getUpdatedAt());
        return dto;
    }
    
    private NurseLabResultDto convertResultToDto(NurseLabResult result) {
        NurseLabResultDto dto = new NurseLabResultDto();
        dto.setLabResultId(result.getLabResultId());
        dto.setLabRequestId(result.getLabRequestId());
        dto.setPatientId(result.getPatientId());
        dto.setTestName(result.getTestName());
        dto.setResultValue(result.getResultValue());
        dto.setUnit(result.getUnit());
        dto.setReferenceRange(result.getReferenceRange());
        dto.setResultStatus(result.getResultStatus());
        dto.setResultDate(result.getResultDate());
        dto.setConfirmedByLabTechId(result.getConfirmedByLabTechId());
        dto.setInterpretation(result.getInterpretation());
        dto.setNotes(result.getNotes());
        dto.setUpdatedAt(result.getUpdatedAt());
        return dto;
    }
}
