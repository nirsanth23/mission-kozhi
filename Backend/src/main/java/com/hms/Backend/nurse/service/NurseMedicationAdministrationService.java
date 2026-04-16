package com.hms.Backend.nurse.service;

import com.hms.Backend.nurse.dto.NurseMedicationAdministrationDto;
import com.hms.Backend.nurse.model.NurseMedicationAdministration;
import com.hms.Backend.nurse.repository.NurseMedicationAdministrationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
public class NurseMedicationAdministrationService {
    
    private final NurseMedicationAdministrationRepository marRepository;
    
    /**
     * Get all medication administrations for a patient
     */
    public List<NurseMedicationAdministrationDto> getMedicationsByPatient(String patientId) {
        return marRepository.findByPatientIdOrderByAdministeredTimeDesc(patientId)
            .stream()
            .map(this::convertToDto)
            .collect(Collectors.toList());
    }
    
    /**
     * Get medications administered by specific nurse
     */
    public List<NurseMedicationAdministrationDto> getMedicationsByNurse(Integer nurseId) {
        return marRepository.findByAdministeredByNurseIdOrderByAdministeredTimeDesc(nurseId)
            .stream()
            .map(this::convertToDto)
            .collect(Collectors.toList());
    }
    
    /**
     * Get medications for a date range
     */
    public List<NurseMedicationAdministrationDto> getMedicationsByDateRange(String patientId, LocalDateTime startTime, LocalDateTime endTime) {
        return marRepository.findMedicationsByPatientAndDateRange(patientId, startTime, endTime)
            .stream()
            .map(this::convertToDto)
            .collect(Collectors.toList());
    }
    
    /**
     * Get medications by status (Administered, Held, Refused, Not Given)
     */
    public List<NurseMedicationAdministrationDto> getMedicationsByStatus(String status) {
        return marRepository.findByStatus(status)
            .stream()
            .map(this::convertToDto)
            .collect(Collectors.toList());
    }
    
    /**
     * Record medication administration
     */
    public NurseMedicationAdministrationDto recordMedicationAdministration(NurseMedicationAdministrationDto dto) {
        NurseMedicationAdministration mar = new NurseMedicationAdministration();
        mar.setPatientId(dto.getPatientId());
        mar.setMedicationId(dto.getMedicationId());
        mar.setMedicationName(dto.getMedicationName());
        mar.setDosage(dto.getDosage());
        mar.setRoute(dto.getRoute());
        mar.setReason(dto.getReason());
        mar.setPrescribedTime(dto.getPrescribedTime());
        mar.setAdministeredTime(LocalDateTime.now());
        mar.setAdministeredByNurseId(dto.getAdministeredByNurseId());
        mar.setAdministrationStatus("Administered");
        mar.setNotes(dto.getNotes());
        mar.setSideEffects(dto.getSideEffects());
        mar.setCreatedAt(LocalDateTime.now());
        
        NurseMedicationAdministration saved = marRepository.save(mar);
        return convertToDto(saved);
    }
    
    /**
     * Hold medication (not administered)
     */
    public NurseMedicationAdministrationDto holdMedication(Integer medAdminId, String reason) {
        NurseMedicationAdministration mar = marRepository.findById(medAdminId)
            .orElseThrow(() -> new RuntimeException("Medication record not found"));
        
        mar.setAdministrationStatus("Held");
        mar.setNotes(reason);
        mar.setUpdatedAt(LocalDateTime.now());
        
        NurseMedicationAdministration updated = marRepository.save(mar);
        return convertToDto(updated);
    }
    
    /**
     * Record refused medication
     */
    public NurseMedicationAdministrationDto refuseMedication(Integer medAdminId, String reason) {
        NurseMedicationAdministration mar = marRepository.findById(medAdminId)
            .orElseThrow(() -> new RuntimeException("Medication record not found"));
        
        mar.setAdministrationStatus("Refused");
        mar.setNotes(reason);
        mar.setUpdatedAt(LocalDateTime.now());
        
        NurseMedicationAdministration updated = marRepository.save(mar);
        return convertToDto(updated);
    }
    
    /**
     * Update medication side effects
     */
    public NurseMedicationAdministrationDto updateSideEffects(Integer medAdminId, String sideEffects) {
        NurseMedicationAdministration mar = marRepository.findById(medAdminId)
            .orElseThrow(() -> new RuntimeException("Medication record not found"));
        
        mar.setSideEffects(sideEffects);
        mar.setUpdatedAt(LocalDateTime.now());
        
        NurseMedicationAdministration updated = marRepository.save(mar);
        return convertToDto(updated);
    }
    
    /**
     * Get medication history for specific medication
     */
    public List<NurseMedicationAdministrationDto> getMedicationHistory(String patientId, Integer medicationId) {
        return marRepository.findMedicationHistoryForPatient(patientId, medicationId)
            .stream()
            .map(this::convertToDto)
            .collect(Collectors.toList());
    }
    
    /**
     * Get paginated medications for patient
     */
    public Page<NurseMedicationAdministrationDto> getPaginatedMedications(String patientId, Pageable pageable) {
        List<NurseMedicationAdministration> medications = marRepository.findByPatientIdOrderByAdministeredTimeDesc(patientId);
        
        int start = (int) pageable.getOffset();
        int end = Math.min((start + pageable.getPageSize()), medications.size());
        
        List<NurseMedicationAdministrationDto> dtos = medications.subList(start, end)
            .stream()
            .map(this::convertToDto)
            .collect(Collectors.toList());
        
        return new PageImpl<>(dtos, pageable, medications.size());
    }
    
    private NurseMedicationAdministrationDto convertToDto(NurseMedicationAdministration mar) {
        NurseMedicationAdministrationDto dto = new NurseMedicationAdministrationDto();
        dto.setMedAdminId(mar.getMedAdminId());
        dto.setPatientId(mar.getPatientId());
        dto.setMedicationId(mar.getMedicationId());
        dto.setMedicationName(mar.getMedicationName());
        dto.setDosage(mar.getDosage());
        dto.setRoute(mar.getRoute());
        dto.setReason(mar.getReason());
        dto.setPrescribedTime(mar.getPrescribedTime());
        dto.setAdministeredTime(mar.getAdministeredTime());
        dto.setAdministeredByNurseId(mar.getAdministeredByNurseId());
        dto.setAdministrationStatus(mar.getAdministrationStatus());
        dto.setNotes(mar.getNotes());
        dto.setSideEffects(mar.getSideEffects());
        dto.setCreatedAt(mar.getCreatedAt());
        dto.setUpdatedAt(mar.getUpdatedAt());
        return dto;
    }
}
