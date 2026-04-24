package com.hms.Backend.doctor.service;

import java.util.ArrayList;
import java.util.List;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import static org.springframework.http.HttpStatus.BAD_REQUEST;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.hms.Backend.doctor.dto.DoctorMedicineDto;
import com.hms.Backend.doctor.dto.DoctorPrescriptionCreateRequestDto;
import com.hms.Backend.doctor.dto.DoctorPrescriptionDto;
import com.hms.Backend.doctor.dto.DoctorPrescriptionItemDto;
import com.hms.Backend.doctor.dto.DoctorPrescriptionItemRequestDto;
import com.hms.Backend.doctor.model.DoctorMedicine;
import com.hms.Backend.doctor.model.DoctorPrescription;
import com.hms.Backend.doctor.model.DoctorPrescriptionItem;
import com.hms.Backend.doctor.model.PatientVisit;
import com.hms.Backend.doctor.repository.DoctorMedicineRepository;
import com.hms.Backend.doctor.repository.DoctorPrescriptionRepository;

@Service
@ConditionalOnProperty(name = "doctor.api.enabled", havingValue = "true", matchIfMissing = true)
public class DoctorPrescriptionService {

    private final DoctorMedicineRepository doctorMedicineRepository;
    private final DoctorPrescriptionRepository doctorPrescriptionRepository;
    private final PatientVisitService patientVisitService;

    public DoctorPrescriptionService(
        DoctorMedicineRepository doctorMedicineRepository,
        DoctorPrescriptionRepository doctorPrescriptionRepository,
        PatientVisitService patientVisitService
    ) {
        this.doctorMedicineRepository = doctorMedicineRepository;
        this.doctorPrescriptionRepository = doctorPrescriptionRepository;
        this.patientVisitService = patientVisitService;
    }

    @Transactional
    public List<DoctorMedicineDto> getMedicines(String query) {
        seedMedicinesIfEmpty();

        List<DoctorMedicine> medicines;
        if (query == null || query.isBlank()) {
            medicines = doctorMedicineRepository.findByActiveTrueOrderByMedicineCodeAsc();
        } else {
            String normalizedQuery = query.trim();
            medicines = doctorMedicineRepository
                .findByActiveTrueAndMedicineCodeContainingIgnoreCaseOrActiveTrueAndMedicineNameContainingIgnoreCaseOrderByMedicineCodeAsc(
                    normalizedQuery,
                    normalizedQuery
                );
        }

        return medicines.stream().map(this::toMedicineDto).toList();
    }

    @Transactional
    public DoctorPrescriptionDto createPrescription(DoctorPrescriptionCreateRequestDto payload) {
        validateCreatePayload(payload);

        String clientRequestId = payload.getClientRequestId().trim();
        DoctorPrescription existingPrescription = doctorPrescriptionRepository
            .findByClientRequestId(clientRequestId)
            .orElse(null);

        if (existingPrescription != null) {
            return toPrescriptionDto(existingPrescription);
        }

        DoctorPrescription prescription = new DoctorPrescription();
        prescription.setClientRequestId(clientRequestId);
        prescription.setDoctorCode(trimToNull(payload.getDoctorCode()));
        prescription.setPatientCode(trimToNull(payload.getPatientCode()));
        prescription.setPatientName(payload.getPatientName().trim());
        prescription.setDoctorName(trimToNull(payload.getDoctorName()));
        prescription.setNotes(trimToNull(payload.getNotes()));
        prescription.setStatus("SENT_TO_PHARMACY");

        Long visitId = resolveVisitId(payload);
        prescription.setVisitId(visitId);

        List<DoctorPrescriptionItem> items = new ArrayList<>();
        for (DoctorPrescriptionItemRequestDto itemRequest : payload.getItems()) {
            DoctorPrescriptionItem item = new DoctorPrescriptionItem();
            item.setMedicineCode(itemRequest.getMedicineCode().trim());
            item.setMedicineName(itemRequest.getMedicineName().trim());
            item.setQuantity(itemRequest.getQuantity().trim());
            item.setMealTime(normalizeMealTime(itemRequest.getMealTime()));
            item.setMorningDose(defaultDose(itemRequest.getMorningDose()));
            item.setAfternoonDose(defaultDose(itemRequest.getAfternoonDose()));
            item.setNightDose(defaultDose(itemRequest.getNightDose()));
            items.add(item);
        }
        prescription.setItems(items);

        DoctorPrescription savedPrescription = doctorPrescriptionRepository.save(prescription);

        return toPrescriptionDto(savedPrescription);
    }

    @Transactional(readOnly = true)
    public List<DoctorPrescriptionDto> getPrescriptionsForPharmacist(String status) {
        if (status == null || status.isBlank()) {
            return doctorPrescriptionRepository.findAllByOrderBySentToPharmacyAtDesc()
                .stream()
                .map(this::toPrescriptionDto)
                .toList();
        }

        String normalizedStatus = status.trim().toUpperCase();
        return doctorPrescriptionRepository.findByStatusOrderBySentToPharmacyAtDesc(normalizedStatus)
            .stream()
            .map(this::toPrescriptionDto)
            .toList();
    }

    private void validateCreatePayload(DoctorPrescriptionCreateRequestDto payload) {
        if (payload == null) {
            throw new ResponseStatusException(BAD_REQUEST, "Prescription payload is required");
        }

        if (payload.getClientRequestId() == null || payload.getClientRequestId().isBlank()) {
            throw new ResponseStatusException(BAD_REQUEST, "Client request ID is required");
        }

        if (payload.getDoctorCode() == null || payload.getDoctorCode().isBlank()) {
            throw new ResponseStatusException(BAD_REQUEST, "Doctor code is required");
        }

        if (payload.getPatientCode() == null || payload.getPatientCode().isBlank()) {
            throw new ResponseStatusException(BAD_REQUEST, "Patient code is required");
        }

        if (payload.getPatientName() == null || payload.getPatientName().isBlank()) {
            throw new ResponseStatusException(BAD_REQUEST, "Patient name is required");
        }

        if (payload.getItems() == null || payload.getItems().isEmpty()) {
            throw new ResponseStatusException(BAD_REQUEST, "At least one medicine is required");
        }

        for (DoctorPrescriptionItemRequestDto item : payload.getItems()) {
            if (item == null
                || item.getMedicineCode() == null || item.getMedicineCode().isBlank()
                || item.getMedicineName() == null || item.getMedicineName().isBlank()
                || item.getQuantity() == null || item.getQuantity().isBlank()) {
                throw new ResponseStatusException(BAD_REQUEST, "Each medicine must include code, name and quantity");
            }
        }
    }

    private String normalizeMealTime(String mealTime) {
        if (mealTime == null || mealTime.isBlank()) {
            return "After Meals";
        }
        return mealTime.trim();
    }

    private String defaultDose(String dose) {
        if (dose == null || dose.isBlank()) {
            return "0";
        }
        return dose.trim();
    }

    private String trimToNull(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }

    private Long resolveVisitId(DoctorPrescriptionCreateRequestDto payload) {
        if (payload.getVisitId() != null) {
            PatientVisit visit = patientVisitService.getVisitOrThrow(payload.getVisitId());
            String patientCode = payload.getPatientCode().trim();
            String doctorCode = payload.getDoctorCode().trim();

            if (!patientCode.equalsIgnoreCase(visit.getPatientCode()) || !doctorCode.equalsIgnoreCase(visit.getDoctorCode())) {
                throw new ResponseStatusException(BAD_REQUEST, "visitId does not match doctor/patient for this prescription");
            }

            return visit.getVisitId();
        }

        PatientVisit visit = patientVisitService.createVisit(
            payload.getPatientCode().trim(),
            payload.getDoctorCode().trim(),
            "prescription",
            payload.getNotes() != null ? payload.getNotes().trim() : null
        );
        return visit.getVisitId();
    }

    private DoctorMedicineDto toMedicineDto(DoctorMedicine medicine) {
        DoctorMedicineDto dto = new DoctorMedicineDto();
        dto.setId(medicine.getId());
        dto.setCode(medicine.getMedicineCode());
        dto.setName(medicine.getMedicineName());
        dto.setUnit(medicine.getUnit());
        return dto;
    }

    private DoctorPrescriptionDto toPrescriptionDto(DoctorPrescription prescription) {
        DoctorPrescriptionDto dto = new DoctorPrescriptionDto();
        dto.setId(prescription.getId());
        dto.setDoctorCode(prescription.getDoctorCode());
        dto.setDoctorName(prescription.getDoctorName());
        dto.setPatientCode(prescription.getPatientCode());
        dto.setPatientName(prescription.getPatientName());
        dto.setStatus(prescription.getStatus());
        dto.setSentToPharmacyAt(prescription.getSentToPharmacyAt());
        dto.setUpdatedAt(prescription.getUpdatedAt());
        dto.setClientRequestId(prescription.getClientRequestId());
        dto.setNotes(prescription.getNotes());
        dto.setVisitId(prescription.getVisitId());
        dto.setItems(
            prescription.getItems().stream().map(item -> {
                DoctorPrescriptionItemDto itemDto = new DoctorPrescriptionItemDto();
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

    private void seedMedicinesIfEmpty() {
        if (doctorMedicineRepository.count() > 0) {
            return;
        }

        saveMedicineIfMissing("D19", "Metformin");
        saveMedicineIfMissing("D21", "Paracetamol");
        saveMedicineIfMissing("D34", "Amoxicillin");
        saveMedicineIfMissing("D45", "Losartan");
        saveMedicineIfMissing("D52", "Atorvastatin");
        saveMedicineIfMissing("D63", "Omeprazole");
    }

    private void saveMedicineIfMissing(String code, String name) {
        if (doctorMedicineRepository.existsByMedicineCodeIgnoreCase(code)) {
            return;
        }

        DoctorMedicine medicine = new DoctorMedicine();
        medicine.setMedicineCode(code);
        medicine.setMedicineName(name);
        medicine.setUnit("Tablets");
        medicine.setActive(true);
        doctorMedicineRepository.save(medicine);
    }
}
