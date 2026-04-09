package com.hms.Backend.pharmacist.controller;

import com.hms.Backend.pharmacist.dto.PrescriptionDto;
import com.hms.Backend.pharmacist.dto.PrescriptionItemDto;
import com.hms.Backend.pharmacist.model.Prescription;
import com.hms.Backend.pharmacist.repository.PrescriptionRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.util.List;

@CrossOrigin(origins = "http://localhost:5173")
@RestController
@RequestMapping("/pharmacist/prescriptions")
public class PrescriptionController {

    @Autowired
    private PrescriptionRepository repository;

    // Fetch pending — what PrescriptionContext.jsx calls
    @GetMapping("/pending")
    public List<PrescriptionDto> getPending() {
        return repository
                .findByStatusOrderBySentToPharmacyAtDesc("SENT_TO_PHARMACY")
                .stream()
                .map(this::toDto)
                .toList();
    }

    // Fetch finished — for patient history section
    @GetMapping("/finished")
    public List<PrescriptionDto> getFinished() {
        return repository
                .findByStatusOrderBySentToPharmacyAtDesc("DISPENSED")
                .stream()
                .map(this::toDto)
                .toList();
    }

    // Get single prescription by id
    @GetMapping("/{id}")
    public PrescriptionDto getById(@PathVariable Long id) {
        return repository.findById(id)
                .map(this::toDto)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Prescription not found"));
    }

    // Pharmacist marks as dispensed
    @PutMapping("/{id}/status")
    public PrescriptionDto updateStatus(@PathVariable Long id, @RequestBody String status) {
        Prescription prescription = repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Prescription not found"));
        prescription.setStatus(status.trim().replace("\"", ""));
        return toDto(repository.save(prescription));
    }

    // Map entity → DTO
    private PrescriptionDto toDto(Prescription p) {
        PrescriptionDto dto = new PrescriptionDto();
        dto.setId(p.getId());
        dto.setDoctorCode(p.getDoctorCode());
        dto.setDoctorName(p.getDoctorName());
        dto.setPatientCode(p.getPatientCode());
        dto.setPatientName(p.getPatientName());
        dto.setStatus(p.getStatus());
        dto.setNotes(p.getNotes());
        dto.setSentToPharmacyAt(p.getSentToPharmacyAt());
        dto.setUpdatedAt(p.getUpdatedAt());
        dto.setItems(
                p.getItems().stream().map(item -> {
                    PrescriptionItemDto itemDto = new PrescriptionItemDto();
                    itemDto.setId(item.getId());
                    itemDto.setMedicineCode(item.getMedicineCode());
                    itemDto.setMedicineName(item.getMedicineName());
                    itemDto.setQuantity(item.getQuantity());
                    itemDto.setMealTime(item.getMealTime());
                    itemDto.setMorningDose(item.getMorningDose());
                    itemDto.setAfternoonDose(item.getAfternoonDose());
                    itemDto.setNightDose(item.getNightDose());
                    return itemDto;
                }).toList()
        );
        return dto;
    }
}