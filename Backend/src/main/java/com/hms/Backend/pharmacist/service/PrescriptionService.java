package com.hms.Backend.pharmacist.service;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import com.hms.Backend.admin.model.DisposalRecord;
import com.hms.Backend.admin.repository.DisposalRecordRepository;
import org.springframework.security.core.context.SecurityContextHolder;

import com.fasterxml.jackson.databind.JsonNode;
import com.hms.Backend.pharmacist.dto.PrescriptionDto;
import com.hms.Backend.pharmacist.dto.PrescriptionItemDto;
import com.hms.Backend.pharmacist.model.Medicine;
import com.hms.Backend.pharmacist.model.MedicineStock;
import com.hms.Backend.pharmacist.model.Prescription;
import com.hms.Backend.pharmacist.repository.MedicineStockRepository;
import com.hms.Backend.pharmacist.repository.PrescriptionRepository;
import com.hms.Backend.receptionist.repository.PatientRegistrationRepository;
import com.hms.Backend.receptionist.model.PatientRegistration;
import com.hms.Backend.admin.repository.DoctorRepository;
import com.hms.Backend.doctor.repository.DoctorPatientRepository;

@Service
@Transactional
public class PrescriptionService {

    @Autowired
    private PrescriptionRepository prescriptionRepository;

    @Autowired
    private DisposalRecordRepository disposalRecordRepository;

    @Autowired
    private PatientRegistrationRepository patientRegistrationRepository;

    @Autowired
    private DoctorRepository doctorRepository;

    @Autowired
    private DoctorPatientRepository doctorPatientRepository;

    @Autowired
    private com.hms.Backend.pharmacist.repository.MedicineRepository medicineRepository;

    @Autowired
    private MedicineStockRepository medicineStockRepository;

    // Return a flat DTO graph to avoid exposing JPA entities and lazy-loading behavior to API clients.
    public PrescriptionDto toDto(Prescription p) {
        PrescriptionDto dto = new PrescriptionDto();
        dto.setId(p.getId());
        dto.setDoctorCode(p.getDoctorCode());
        dto.setDoctorName(p.getDoctorName());
        dto.setPatientCode(p.getPatientCode());
        dto.setPatientName(p.getPatientName());
        // Populate patient age, allergies, and demographics from registration data if available (receptionist filled)
        if (p.getPatientCode() != null) {
            patientRegistrationRepository.findByPatientId(p.getPatientCode())
                .ifPresentOrElse(pr -> {
                    dto.setPatientAge(pr.getAge());
                    dto.setAllergies(pr.getAllergies());
                    dto.setPatientPhone(pr.getMobileNumber());
                    dto.setPatientGender(pr.getGender());
                }, () -> {
                    doctorPatientRepository.findByPatientCode(p.getPatientCode())
                        .ifPresent(dp -> {
                            if (dp.getDateOfBirth() != null) {
                                dto.setPatientAge(java.time.Period.between(dp.getDateOfBirth(), java.time.LocalDate.now()).getYears());
                            }
                            dto.setPatientPhone(dp.getMobileNumber());
                            dto.setPatientGender("-");
                            dto.setAllergies(dp.getAllergies());
                        });
                });
        }
        // Populate doctor contact/qualifications from doctors registry if available
        if (p.getDoctorCode() != null) {
            doctorRepository.findByDoctorId(p.getDoctorCode())
                .or(() -> doctorRepository.findByEmailIgnoreCase(p.getDoctorCode()))
                .ifPresent(dr -> {
                    dto.setDoctorPhone(dr.getPhone());
                    dto.setDoctorSpecialization(dr.getSpecialization());
                    dto.setDoctorQualifications(dr.getQualifications());
                });
        }
        dto.setStatus(p.getStatus());
        dto.setPriority(p.getPriority());
        dto.setNotes(p.getNotes());
        dto.setSentToPharmacyAt(p.getSentToPharmacyAt());
        dto.setUpdatedAt(p.getUpdatedAt());

        List<PrescriptionItemDto> itemDtos = p.getItems().stream().map(item -> {
            PrescriptionItemDto itemDto = new PrescriptionItemDto();
            itemDto.setId(item.getId());
            itemDto.setMedicineCode(item.getMedicineCode());
            itemDto.setMedicineName(item.getMedicineName());
            itemDto.setQuantity(item.getQuantity());
            itemDto.setMealTime(item.getMealTime());
            itemDto.setMorningDose(item.getMorningDose());
            itemDto.setAfternoonDose(item.getAfternoonDose());
            itemDto.setNightDose(item.getNightDose());
            itemDto.setDuration(item.getDuration());
            itemDto.setSpecialInstructions(item.getSpecialInstructions());

            BigDecimal unitPrice = BigDecimal.ZERO;
            String strength = "";
            String dosageForm = "";
            String expiryDate = "";
            if (item.getMedicineName() != null) {
                Optional<com.hms.Backend.pharmacist.model.Medicine> medOpt = medicineRepository.findByNameIgnoreCase(item.getMedicineName().trim());
                if (medOpt.isPresent()) {
                    com.hms.Backend.pharmacist.model.Medicine med = medOpt.get();
                    unitPrice = med.getPrice() != null ? med.getPrice() : BigDecimal.ZERO;
                    strength = med.getStrength();
                    dosageForm = med.getDosageForm();
                    expiryDate = (med.getStockBatches() != null && !med.getStockBatches().isEmpty()) 
                        ? med.getStockBatches().get(0).getExpiryDate() 
                        : "";
                }
            }
            itemDto.setUnitPrice(unitPrice);
            double qty = parseQuantity(item.getQuantity());
            BigDecimal lineTotal = unitPrice.multiply(BigDecimal.valueOf(qty)).setScale(2, java.math.RoundingMode.HALF_UP);
            itemDto.setLineTotal(lineTotal);
            itemDto.setStrength(strength);
            itemDto.setDosageForm(dosageForm);
            itemDto.setExpiryDate(expiryDate);
            return itemDto;
        }).toList();

        dto.setItems(itemDtos);

        BigDecimal dbBilledAmount = p.getBilledAmount();
        if (dbBilledAmount != null) {
            dto.setBilledAmount(dbBilledAmount);
        } else {
            BigDecimal computedBilledAmount = BigDecimal.ZERO;
            for (PrescriptionItemDto itemDto : itemDtos) {
                if (itemDto.getLineTotal() != null) {
                    computedBilledAmount = computedBilledAmount.add(itemDto.getLineTotal());
                }
            }
            dto.setBilledAmount(computedBilledAmount.setScale(2, java.math.RoundingMode.HALF_UP));
        }

        return dto;
    }

    // Keep pending and finished endpoints separate so each client view can be fetched independently.
    public List<PrescriptionDto> getPendingPrescriptions() {
        return prescriptionRepository
                .findByStatusOrderBySentToPharmacyAtDesc("SENT_TO_PHARMACY")
                .stream()
                .filter(p -> p.getDeleted() == null || !p.getDeleted())
                .map(this::toDto)
                .toList();
    }

    public List<PrescriptionDto> getFinishedPrescriptions() {
        return prescriptionRepository
                .findByStatusOrderBySentToPharmacyAtDesc("DISPENSED")
                .stream()
                .filter(p -> p.getDeleted() == null || !p.getDeleted())
                .map(this::toDto)
                .toList();
    }

    public PrescriptionDto getPrescriptionById(Long id) {
        return prescriptionRepository.findById(id)
                .filter(p -> p.getDeleted() == null || !p.getDeleted())
                .map(this::toDto)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Prescription not found"));
    }

    // Accept both raw-string and object payloads to stay compatible with existing client calls.
    public PrescriptionDto updatePrescriptionStatus(Long id, JsonNode payload) {
        Prescription prescription = prescriptionRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Prescription not found"));

        // Stamp update time whenever pharmacy touches status so history views have a reliable timeline.
        String previousStatus = prescription.getStatus();
        String status = extractStatus(payload);
        prescription.setStatus(status);
        prescription.setUpdatedAt(LocalDateTime.now());

        BigDecimal billedAmount = extractBilledAmount(payload);
        if (billedAmount != null) {
            prescription.setBilledAmount(billedAmount);
        }

        // Deduct stock for every dispensed medicine only on the first DISPENSED transition
        // to avoid double-deducting if the endpoint is called again on an already-dispensed prescription.
        if ("DISPENSED".equalsIgnoreCase(status) && !"DISPENSED".equalsIgnoreCase(previousStatus)) {
            deductStockForPrescription(prescription);
        }

        return toDto(prescriptionRepository.save(prescription));
    }

    /**
     * Deduct the dispensed quantity for each item from the medicine's stock batches
     * using a FIFO strategy (smallest batch id consumed first).
     * Batches are set to 0 rather than deleted to preserve the audit trail.
     */
    private void deductStockForPrescription(Prescription prescription) {
        if (prescription.getItems() == null) return;

        for (com.hms.Backend.pharmacist.model.PrescriptionItem item : prescription.getItems()) {
            String medicineName = item.getMedicineName();
            if (medicineName == null || medicineName.isBlank()) continue;

            int qtyToDeduct = (int) Math.round(parseQuantity(item.getQuantity()));
            if (qtyToDeduct <= 0) continue;

            Optional<Medicine> medOpt = medicineRepository.findByNameIgnoreCase(medicineName.trim());
            if (medOpt.isEmpty()) {
                // Medicine not found in inventory — skip gracefully so dispense is not blocked.
                continue;
            }

            Medicine medicine = medOpt.get();
            List<MedicineStock> batches = medicine.getStockBatches();
            if (batches == null || batches.isEmpty()) continue;

            // Sort batches by id (ascending) for FIFO deduction; earliest batch is consumed first.
            List<MedicineStock> sorted = batches.stream()
                    .sorted(Comparator.comparingLong(MedicineStock::getId))
                    .toList();

            int remaining = qtyToDeduct;
            for (MedicineStock batch : sorted) {
                if (remaining <= 0) break;
                int batchQty = batch.getQuantity() != null ? batch.getQuantity() : 0;
                if (batchQty <= 0) continue;

                int deduct = Math.min(batchQty, remaining);
                batch.setQuantity(batchQty - deduct);
                medicineStockRepository.save(batch);
                remaining -= deduct;
            }
        }
    }

    private String extractStatus(JsonNode payload) {
        if (payload == null || payload.isNull()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Status payload is required");
        }

        // Support legacy clients that send a plain string while newer clients send a JSON object.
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
        // Ignore billing extraction for non-object payloads so status-only updates remain valid.
        if (payload == null || payload.isNull() || payload.isTextual()) {
            return null;
        }

        JsonNode billedNode = payload.get("billedAmount");
        if (billedNode == null || billedNode.isNull() || billedNode.asText("").isBlank()) {
            return null;
        }

        try {
            // Normalize precision early so downstream reports and exports use consistent currency scale.
            return new BigDecimal(billedNode.asText()).setScale(2, java.math.RoundingMode.HALF_UP);
        } catch (NumberFormatException ex) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid billedAmount value");
        }
    }

    private double parseQuantity(String value) {
        if (value == null || value.trim().isEmpty()) {
            return 0.0;
        }
        try {
            java.util.regex.Matcher matcher = java.util.regex.Pattern.compile("[0-9]+(?:\\.[0-9]+)?").matcher(value);
            if (matcher.find()) {
                return Double.parseDouble(matcher.group());
            }
        } catch (Exception e) {
            // Ignore
        }
        return 0.0;
    }

    public void deletePrescription(Long id, String reason) {
        Prescription p = prescriptionRepository.findById(id)
                .filter(pres -> pres.getDeleted() == null || !pres.getDeleted())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Prescription not found"));
        
        p.setDeleted(true);
        p.setUpdatedAt(LocalDateTime.now());
        prescriptionRepository.save(p);

        DisposalRecord record = new DisposalRecord();
        record.setRecordType("PRESCRIPTION");
        record.setOriginalId(p.getId());
        record.setReferenceCode("T" + String.format("%04d", p.getId()));
        record.setItemName("Prescription for " + p.getPatientName() + " (by Dr. " + p.getDoctorName() + ")");
        record.setReason(reason != null && !reason.trim().isEmpty() ? reason : "Cancelled");
        record.setDetails("Doctor: " + p.getDoctorName() + " (" + p.getDoctorCode() + "), Patient: " + p.getPatientName() + " (" + p.getPatientCode() + "), Notes: " + p.getNotes());
        record.setDisposedAt(LocalDateTime.now());
        record.setDisposedBy(getCurrentUsername());
        disposalRecordRepository.save(record);
    }

    private String getCurrentUsername() {
        try {
            var auth = SecurityContextHolder.getContext().getAuthentication();
            if (auth != null) {
                return auth.getName();
            }
        } catch (Exception e) {
            // Ignored
        }
        return "System";
    }
}
