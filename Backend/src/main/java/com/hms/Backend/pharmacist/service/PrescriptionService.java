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
    private com.hms.Backend.doctor.repository.PatientAllergyRepository patientAllergyRepository;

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

            // Also check doctor-recorded allergies from patient_allergies repository
            if (dto.getAllergies() == null || dto.getAllergies().trim().isEmpty() || "none".equalsIgnoreCase(dto.getAllergies().trim())) {
                List<com.hms.Backend.doctor.model.PatientAllergy> recordedAllergies = patientAllergyRepository.findByPatientId(p.getPatientCode());
                if (recordedAllergies != null && !recordedAllergies.isEmpty()) {
                    String joinedAllergies = recordedAllergies.stream()
                        .map(com.hms.Backend.doctor.model.PatientAllergy::getAllergyDetails)
                        .filter(a -> a != null && !a.trim().isEmpty())
                        .distinct()
                        .collect(java.util.stream.Collectors.joining(", "));
                    if (!joinedAllergies.isEmpty()) {
                        dto.setAllergies(joinedAllergies);
                    }
                }
            }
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
        dto.setPaymentMethod(p.getPaymentMethod());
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
            int availableStock = 0;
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
                    if (med.getStockBatches() != null) {
                        availableStock = med.getStockBatches().stream()
                                .mapToInt(b -> b.getQuantity() != null ? Math.max(0, b.getQuantity()) : 0)
                                .sum();
                    }
                }
            }
            itemDto.setUnitPrice(unitPrice);
            double qty = parseQuantity(item.getQuantity());
            BigDecimal lineTotal = unitPrice.multiply(BigDecimal.valueOf(qty)).setScale(2, java.math.RoundingMode.HALF_UP);
            itemDto.setLineTotal(lineTotal);
            itemDto.setStrength(strength);
            itemDto.setDosageForm(dosageForm);
            itemDto.setExpiryDate(expiryDate);
            itemDto.setAvailableStock(availableStock);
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
    // Pending prescriptions follow Critical-first, then FIFO (prescribed first / oldest timestamp at the top).
    public List<PrescriptionDto> getPendingPrescriptions() {
        return prescriptionRepository
                .findAll()
                .stream()
                .filter(p -> (p.getDeleted() == null || !p.getDeleted()) && "SENT_TO_PHARMACY".equalsIgnoreCase(p.getStatus()))
                .sorted((a, b) -> {
                    int pA = getPriorityRank(a.getPriority());
                    int pB = getPriorityRank(b.getPriority());
                    if (pA != pB) {
                        return Integer.compare(pA, pB);
                    }
                    if (a.getSentToPharmacyAt() != null && b.getSentToPharmacyAt() != null) {
                        int timeCmp = a.getSentToPharmacyAt().compareTo(b.getSentToPharmacyAt());
                        if (timeCmp != 0) return timeCmp;
                    } else if (a.getSentToPharmacyAt() != null) {
                        return -1;
                    } else if (b.getSentToPharmacyAt() != null) {
                        return 1;
                    }
                    Long idA = a.getId() != null ? a.getId() : 0L;
                    Long idB = b.getId() != null ? b.getId() : 0L;
                    return Long.compare(idA, idB);
                })
                .map(this::toDto)
                .toList();
    }

    private int getPriorityRank(String priority) {
        if (priority == null) return 3;
        String p = priority.trim().toUpperCase();
        if (p.equals("CRITICAL") || p.equals("EMERGENCY")) return 1;
        if (p.equals("URGENT") || p.equals("HIGH")) return 2;
        return 3;
    }

    public List<PrescriptionDto> getFinishedPrescriptions() {
        return prescriptionRepository
                .findByStatusInOrderBySentToPharmacyAtDesc(List.of("DISPENSED", "CANCELLED", "REJECTED"))
                .stream()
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

        // Validate stock availability before changing status to DISPENSED
        if ("DISPENSED".equalsIgnoreCase(status) && !"DISPENSED".equalsIgnoreCase(previousStatus)) {
            validateStockForPrescription(prescription);
            deductStockForPrescription(prescription);
        }

        prescription.setStatus(status);
        prescription.setUpdatedAt(LocalDateTime.now());

        String paymentMethod = extractPaymentMethod(payload);
        if (paymentMethod != null && !paymentMethod.isBlank()) {
            prescription.setPaymentMethod(paymentMethod);
        }

        BigDecimal billedAmount = extractBilledAmount(payload);
        if (billedAmount != null) {
            prescription.setBilledAmount(billedAmount);
        }

        return toDto(prescriptionRepository.save(prescription));
    }

    /**
     * Validate that all prescribed items have sufficient stock available in inventory.
     * Throws ResponseStatusException if any item exceeds the available stock.
     */
    private void validateStockForPrescription(Prescription prescription) {
        if (prescription.getItems() == null) return;

        for (com.hms.Backend.pharmacist.model.PrescriptionItem item : prescription.getItems()) {
            String medicineName = item.getMedicineName();
            if (medicineName == null || medicineName.isBlank()) continue;

            int requiredQty = (int) Math.round(parseQuantity(item.getQuantity()));
            if (requiredQty <= 0) continue;

            Optional<Medicine> medOpt = medicineRepository.findByNameIgnoreCase(medicineName.trim());
            if (medOpt.isEmpty()) {
                throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Cannot dispense: Medicine '" + medicineName + "' is not registered in pharmacy inventory."
                );
            }

            Medicine medicine = medOpt.get();
            List<MedicineStock> batches = medicine.getStockBatches();
            int totalAvailable = 0;
            if (batches != null) {
                totalAvailable = batches.stream()
                        .mapToInt(b -> b.getQuantity() != null ? Math.max(0, b.getQuantity()) : 0)
                        .sum();
            }

            if (requiredQty > totalAvailable) {
                throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Cannot dispense prescription: Insufficient inventory stock for '" + medicineName + "'. Prescribed: " + requiredQty + ", Available in pharmacy: " + totalAvailable
                );
            }
        }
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

    private String extractPaymentMethod(JsonNode payload) {
        if (payload == null) {
            return null;
        }
        if (payload.hasNonNull("paymentMethod") && !payload.get("paymentMethod").asText("").isBlank()) {
            return payload.get("paymentMethod").asText().trim();
        }
        if (payload.hasNonNull("paymentType") && !payload.get("paymentType").asText("").isBlank()) {
            return payload.get("paymentType").asText().trim();
        }
        return null;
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
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Prescription not found"));
        
        p.setStatus("CANCELLED");
        p.setDeleted(false);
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
