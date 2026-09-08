package com.hms.Backend.admin.service;

import java.time.LocalDateTime;
import java.util.List;
import org.springframework.data.domain.Sort;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import static org.springframework.http.HttpStatus.NOT_FOUND;

import com.hms.Backend.admin.model.BloodUnit;
import com.hms.Backend.admin.model.DisposalRecord;
import com.hms.Backend.admin.repository.BloodDonorRepository;
import com.hms.Backend.admin.repository.BloodUnitRepository;
import com.hms.Backend.admin.repository.DisposalRecordRepository;

@Service
public class BloodUnitService {

    /** Prefix of the generated blood unit codes (BLD-1, BLD-2, ...). */
    private static final String PREFIX = "BLD-";

    private final BloodUnitRepository bloodUnitRepository;
    private final BloodDonorRepository bloodDonorRepository;
    private final DisposalRecordRepository disposalRecordRepository;

    public BloodUnitService(
            BloodUnitRepository bloodUnitRepository, 
            BloodDonorRepository bloodDonorRepository,
            DisposalRecordRepository disposalRecordRepository) {
        this.bloodUnitRepository = bloodUnitRepository;
        this.bloodDonorRepository = bloodDonorRepository;
        this.disposalRecordRepository = disposalRecordRepository;
    }

    @Transactional(readOnly = true)
    public List<BloodUnit> getAllBloodUnits() {
        return bloodUnitRepository.findAllActiveUnits();
    }

    @Transactional(readOnly = true)
    public BloodUnit getBloodUnitById(Long id) {
        return findOrThrow(id);
    }

    @Transactional
    public BloodUnit createBloodUnit(BloodUnit payload) {
        BloodUnit unit = new BloodUnit();
        unit.setUnitId(resolveAvailableUnitId(payload.getUnitId()));
        unit.setBloodGroup(payload.getBloodGroup());
        unit.setComponentType(payload.getComponentType());
        unit.setDonorId(payload.getDonorId());
        unit.setDonorName(payload.getDonorName());
        unit.setCollectionDate(payload.getCollectionDate());
        unit.setExpirationDate(payload.getExpirationDate());
        unit.setQuantity(payload.getQuantity());
        unit.setTemperature(payload.getTemperature());
        unit.setStorageLocation(payload.getStorageLocation());
        unit.setTestStatus(payload.getTestStatus());
        unit.setStatus(payload.getStatus());
        unit.setRemarks(payload.getRemarks());

        // Increment donor donation count by the number of units donated
        if (payload.getDonorId() != null && !payload.getDonorId().trim().isEmpty()) {
            int donatedQty = payload.getQuantity() != null ? payload.getQuantity() : 1;
            bloodDonorRepository.findByDonorId(payload.getDonorId().trim()).ifPresent(donor -> {
                donor.setTotalDonations(donor.getTotalDonations() + donatedQty);
                if (payload.getCollectionDate() != null) {
                    try {
                        java.time.format.DateTimeFormatter formatter = java.time.format.DateTimeFormatter.ofPattern("MMM dd, yyyy");
                        donor.setLastDonated(payload.getCollectionDate().format(formatter));
                    } catch (Exception e) {
                        donor.setLastDonated(payload.getCollectionDate().toString());
                    }
                }
                bloodDonorRepository.save(donor);
            });
        }

        return bloodUnitRepository.save(unit);
    }

    @Transactional
    public BloodUnit updateBloodUnit(Long id, BloodUnit payload) {
        BloodUnit unit = findOrThrow(id);
        
        String oldDonorId = unit.getDonorId();
        String newDonorId = payload.getDonorId();
        java.time.LocalDate oldDate = unit.getCollectionDate();
        java.time.LocalDate newDate = payload.getCollectionDate();
        Integer oldQty = unit.getQuantity() != null ? unit.getQuantity() : 1;
        Integer newQty = payload.getQuantity() != null ? payload.getQuantity() : 1;

        unit.setUnitId(payload.getUnitId());
        unit.setBloodGroup(payload.getBloodGroup());
        unit.setComponentType(payload.getComponentType());
        unit.setDonorId(payload.getDonorId());
        unit.setDonorName(payload.getDonorName());
        unit.setCollectionDate(payload.getCollectionDate());
        unit.setExpirationDate(payload.getExpirationDate());
        unit.setQuantity(payload.getQuantity());
        unit.setTemperature(payload.getTemperature());
        unit.setStorageLocation(payload.getStorageLocation());
        unit.setTestStatus(payload.getTestStatus());
        unit.setStatus(payload.getStatus());
        unit.setRemarks(payload.getRemarks());

        // If donor changed
        if (newDonorId != null && !newDonorId.trim().isEmpty() && !newDonorId.trim().equals(oldDonorId)) {
            // Decrement old donor by old unit quantity
            if (oldDonorId != null && !oldDonorId.trim().isEmpty()) {
                bloodDonorRepository.findByDonorId(oldDonorId.trim()).ifPresent(oldDonor -> {
                    oldDonor.setTotalDonations(Math.max(0, oldDonor.getTotalDonations() - oldQty));
                    bloodDonorRepository.save(oldDonor);
                });
            }
            // Increment new donor by new unit quantity & update lastDonated
            bloodDonorRepository.findByDonorId(newDonorId.trim()).ifPresent(newDonor -> {
                newDonor.setTotalDonations(newDonor.getTotalDonations() + newQty);
                if (newDate != null) {
                    try {
                        java.time.format.DateTimeFormatter formatter = java.time.format.DateTimeFormatter.ofPattern("MMM dd, yyyy");
                        newDonor.setLastDonated(newDate.format(formatter));
                    } catch (Exception e) {
                        newDonor.setLastDonated(newDate.toString());
                    }
                }
                bloodDonorRepository.save(newDonor);
            });
        } 
        // If donor is the same
        else if (newDonorId != null && !newDonorId.trim().isEmpty()) {
            bloodDonorRepository.findByDonorId(newDonorId.trim()).ifPresent(donor -> {
                boolean updated = false;
                if (!oldQty.equals(newQty)) {
                    int diff = newQty - oldQty;
                    donor.setTotalDonations(Math.max(0, donor.getTotalDonations() + diff));
                    updated = true;
                }
                if (newDate != null && !newDate.equals(oldDate)) {
                    try {
                        java.time.format.DateTimeFormatter formatter = java.time.format.DateTimeFormatter.ofPattern("MMM dd, yyyy");
                        donor.setLastDonated(newDate.format(formatter));
                    } catch (Exception e) {
                        donor.setLastDonated(newDate.toString());
                    }
                    updated = true;
                }
                if (updated) {
                    bloodDonorRepository.save(donor);
                }
            });
        }

        return bloodUnitRepository.save(unit);
    }

    @Transactional
    public void deleteBloodUnit(Long id, String reason) {
        BloodUnit unit = findOrThrow(id);
        unit.setDeleted(true);
        unit.setStatus("Discarded");
        bloodUnitRepository.save(unit);

        String donorId = unit.getDonorId();
        int unitQty = unit.getQuantity() != null ? unit.getQuantity() : 1;
        if (donorId != null && !donorId.trim().isEmpty()) {
            bloodDonorRepository.findByDonorId(donorId.trim()).ifPresent(donor -> {
                donor.setTotalDonations(Math.max(0, donor.getTotalDonations() - unitQty));
                bloodDonorRepository.save(donor);
            });
        }

        // Log disposal record for Disposal & Dispatch Management
        DisposalRecord record = new DisposalRecord();
        record.setRecordType("BLOOD_UNIT");
        record.setOriginalId(unit.getId());
        record.setReferenceCode(unit.getUnitId());
        record.setItemName(unit.getComponentType() + " (" + unit.getBloodGroup() + ")");
        record.setReason(reason != null && !reason.trim().isEmpty() ? reason : "Discarded / Expired");
        record.setDetails("BloodGroup: " + unit.getBloodGroup() + ", Component: " + unit.getComponentType() + ", Quantity: " + unitQty + " Units, Donor: " + (unit.getDonorName() != null ? unit.getDonorName() : "Unknown") + " (" + (unit.getDonorId() != null ? unit.getDonorId() : "N/A") + "), Expiry: " + unit.getExpirationDate() + ", Storage: " + unit.getStorageLocation());
        record.setDisposedAt(LocalDateTime.now());
        record.setDisposedBy(getCurrentUsername());
        disposalRecordRepository.save(record);
    }

    public void deleteBloodUnit(Long id) {
        deleteBloodUnit(id, null);
    }

    /**
     * Returns a unit_id that is free to insert.
     *
     * The Add Blood Unit form derives its next code from the units it can see, but
     * findAllActiveUnits() hides soft-deleted rows -- and a soft delete does not release the
     * unique constraint on unit_id. So once any unit had been discarded, the form kept
     * proposing a code that was still taken and the insert failed with a constraint
     * violation that surfaced only as a generic "Failed to register blood unit".
     *
     * Rather than reject the request, keep the requested code when it is free and otherwise
     * roll forward to the next unused BLD-n.
     */
    private String resolveAvailableUnitId(String requestedUnitId) {
        String requested = requestedUnitId != null ? requestedUnitId.trim() : "";

        if (!requested.isEmpty() && !bloodUnitRepository.existsByUnitId(requested)) {
            return requested;
        }

        java.util.Set<String> taken = new java.util.HashSet<>();
        for (String existing : bloodUnitRepository.findAllUnitIds()) {
            if (existing != null) {
                taken.add(existing.trim());
            }
        }

        int highest = 0;
        for (String existing : taken) {
            if (existing.startsWith(PREFIX)) {
                try {
                    highest = Math.max(highest, Integer.parseInt(existing.substring(PREFIX.length()).trim()));
                } catch (NumberFormatException ignored) {
                    // Non-numeric suffix -- not part of the generated sequence.
                }
            }
        }

        int next = highest + 1;
        while (taken.contains(PREFIX + next)) {
            next++;
        }
        return PREFIX + next;
    }

    private BloodUnit findOrThrow(Long id) {
        return bloodUnitRepository.findById(id)
            .filter(u -> u.getDeleted() == null || !u.getDeleted())
            .orElseThrow(() -> new ResponseStatusException(NOT_FOUND, "Blood unit not found"));
    }

    private String getCurrentUsername() {
        try {
            var auth = SecurityContextHolder.getContext().getAuthentication();
            if (auth != null && auth.getName() != null && !auth.getName().trim().isEmpty()) {
                return auth.getName();
            }
        } catch (Exception e) {
            // Ignore security context lookup failure
        }
        return "Admin";
    }
}
