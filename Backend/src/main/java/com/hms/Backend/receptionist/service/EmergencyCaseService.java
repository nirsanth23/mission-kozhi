package com.hms.Backend.receptionist.service;

import com.hms.Backend.admin.dto.EmergencyCaseDto;
import com.hms.Backend.receptionist.model.EmergencyCase;
import com.hms.Backend.receptionist.model.PatientRegistration;
import com.hms.Backend.receptionist.repository.EmergencyCaseRepository;
import com.hms.Backend.receptionist.repository.PatientRegistrationRepository;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class EmergencyCaseService {

    private final EmergencyCaseRepository repository;
    private final PatientRegistrationService patientService;

    public List<EmergencyCaseDto> getAllCases() {
        return repository.findAll().stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    public EmergencyCaseDto createCase(EmergencyCaseDto dto) {
        EmergencyCase entity = new EmergencyCase();
        
        // Auto-generate case number
        String lastNum = repository.findLastCaseNumber();
        String nextNum = generateNextCaseNumber(lastNum);
        
        // Auto-generate Patient ID and reserve it
        String nextPatientId = patientService.getNextPatientId();
        
        PatientRegistration placeholder = new PatientRegistration();
        // Generate a temporary NIC that passes the 12-digit validation
        String numericId = nextPatientId.replaceAll("\\D", "");
        String tempNic = String.format("999%09d", Integer.parseInt(numericId));
        
        placeholder.setNic(tempNic);
        placeholder.setPatientId(nextPatientId);
        placeholder.setName(dto.getPatientName());
        placeholder.setAge(dto.getAge());
        placeholder.setGender(dto.getGender());
        
        // Only set mobile number if it's a valid 10-digit number to pass validation
        if (dto.getContactNumber() != null && dto.getContactNumber().replaceAll("\\D", "").length() == 10) {
            placeholder.setMobileNumber(dto.getContactNumber().replaceAll("\\D", ""));
        }
        
        patientService.registerPatient(placeholder);

        entity.setCaseNumber(nextNum);
        entity.setPatientId(nextPatientId);
        entity.setPatientName(dto.getPatientName());
        entity.setAge(dto.getAge());
        entity.setGender(dto.getGender());
        entity.setCondition(dto.getCondition());
        entity.setArrivalTime(dto.getArrivalTime() != null ? dto.getArrivalTime() : LocalDateTime.now());
        entity.setStatus(dto.getStatus() != null ? dto.getStatus() : "Waiting");
        entity.setContactNumber(dto.getContactNumber());
        entity.setEmergencyType(dto.getEmergencyType());
        entity.setNotes(dto.getNotes());

        return toDto(repository.save(entity));
    }

    public EmergencyCaseDto updateCase(Long id, EmergencyCaseDto dto) {
        EmergencyCase entity = repository.findById(id)
                .orElseThrow(() -> new RuntimeException("Case not found"));
        
        entity.setPatientName(dto.getPatientName());
        entity.setAge(dto.getAge());
        entity.setGender(dto.getGender());
        entity.setCondition(dto.getCondition());
        entity.setContactNumber(dto.getContactNumber());
        entity.setEmergencyType(dto.getEmergencyType());
        entity.setNotes(dto.getNotes());
        entity.setStatus(dto.getStatus());

        return toDto(repository.save(entity));
    }

    public EmergencyCaseDto updateStatus(Long id, String status) {
        EmergencyCase entity = repository.findById(id)
                .orElseThrow(() -> new RuntimeException("Case not found"));
        entity.setStatus(status);
        return toDto(repository.save(entity));
    }

    public void deleteCase(Long id) {
        repository.deleteById(id);
    }

    private String generateNextCaseNumber(String lastNum) {
        if (lastNum == null || lastNum.isEmpty()) {
            return "E-001";
        }
        try {
            int num = Integer.parseInt(lastNum.substring(2)) + 1;
            return String.format("E-%03d", num);
        } catch (Exception e) {
            return "E-" + System.currentTimeMillis();
        }
    }

    private EmergencyCaseDto toDto(EmergencyCase entity) {
        EmergencyCaseDto dto = new EmergencyCaseDto();
        dto.setId(entity.getId());
        dto.setCaseNumber(entity.getCaseNumber());
        dto.setPatientId(entity.getPatientId());
        dto.setPatientName(entity.getPatientName());
        dto.setAge(entity.getAge());
        dto.setGender(entity.getGender());
        dto.setCondition(entity.getCondition());
        dto.setArrivalTime(entity.getArrivalTime());
        dto.setStatus(entity.getStatus());
        dto.setContactNumber(entity.getContactNumber());
        dto.setEmergencyType(entity.getEmergencyType());
        dto.setNotes(entity.getNotes());
        return dto;
    }
}
