package com.hms.Backend.pharmacist.controller;

import com.hms.Backend.pharmacist.dto.PrescriptionDto;
import com.hms.Backend.pharmacist.dto.PrescriptionItemDto;
import com.hms.Backend.pharmacist.model.Prescription;
import com.hms.Backend.pharmacist.repository.PrescriptionRepository;
import com.fasterxml.jackson.databind.JsonNode;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
@RestController
@RequestMapping("/api/pharmacist/prescriptions")
public class PrescriptionController {

    @Autowired
    private PrescriptionRepository repository;

    // Keep pending and finished endpoints separate so each client view can be fetched independently.
    @GetMapping("/pending")
    public List<PrescriptionDto> getPending() {
        return repository
                .findByStatusOrderBySentToPharmacyAtDesc("SENT_TO_PHARMACY")
                .stream()
                .map(this::toDto)
                .toList();
    }

    @GetMapping("/finished")
    public List<PrescriptionDto> getFinished() {
        return repository
                .findByStatusOrderBySentToPharmacyAtDesc("DISPENSED")
                .stream()
                .map(this::toDto)
                .toList();
    }

    @GetMapping("/{id}")
    public PrescriptionDto getById(@PathVariable Long id) {
        return repository.findById(id)
                .map(this::toDto)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Prescription not found"));
    }

    // Accept both raw-string and object payloads to stay compatible with existing client calls.
    @PutMapping("/{id}/status")
    public PrescriptionDto updateStatus(@PathVariable Long id, @RequestBody JsonNode payload) {
        Prescription prescription = repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Prescription not found"));

        String status = extractStatus(payload);
        prescription.setStatus(status);
        prescription.setUpdatedAt(LocalDateTime.now());

        BigDecimal billedAmount = extractBilledAmount(payload);
        if (billedAmount != null) {
            prescription.setBilledAmount(billedAmount);
        }

        return toDto(repository.save(prescription));
    }

    private String extractStatus(JsonNode payload) {
        if (payload == null || payload.isNull()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Status payload is required");
        }

        if (payload.isTextual()) {
            String textStatus = payload.asText("").trim();
            if (textStatus.isEmpty()) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Status cannot be empty");
            }
            return textStatus;
        }

        String objectStatus = payload.path("status").asText("").trim();
        if (objectStatus.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Status cannot be empty");
        }
        return objectStatus;
    }

    private BigDecimal extractBilledAmount(JsonNode payload) {
        if (payload == null || payload.isNull() || payload.isTextual()) {
            return null;
        }

        JsonNode billedNode = payload.get("billedAmount");
        if (billedNode == null || billedNode.isNull() || billedNode.asText("").isBlank()) {
            return null;
        }

        try {
            return new BigDecimal(billedNode.asText()).setScale(2, java.math.RoundingMode.HALF_UP);
        } catch (NumberFormatException ex) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid billedAmount value");
        }
    }

    // Return a flat DTO graph to avoid exposing JPA entities and lazy-loading behavior to API clients.
    private PrescriptionDto toDto(Prescription p) {
        PrescriptionDto dto = new PrescriptionDto();
        dto.setId(p.getId());
        dto.setDoctorCode(p.getDoctorCode());
        dto.setDoctorName(p.getDoctorName());
        dto.setPatientCode(p.getPatientCode());
        dto.setPatientName(p.getPatientName());
        dto.setStatus(p.getStatus());
        dto.setNotes(p.getNotes());
        dto.setBilledAmount(p.getBilledAmount());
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
