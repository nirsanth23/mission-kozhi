package com.hms.Backend.admin.service;

import java.util.List;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import static org.springframework.http.HttpStatus.NOT_FOUND;

import com.hms.Backend.admin.model.BloodUnit;
import com.hms.Backend.admin.repository.BloodDonorRepository;
import com.hms.Backend.admin.repository.BloodUnitRepository;

@Service
public class BloodUnitService {

    private final BloodUnitRepository bloodUnitRepository;
    private final BloodDonorRepository bloodDonorRepository;

    public BloodUnitService(BloodUnitRepository bloodUnitRepository, BloodDonorRepository bloodDonorRepository) {
        this.bloodUnitRepository = bloodUnitRepository;
        this.bloodDonorRepository = bloodDonorRepository;
    }

    @Transactional(readOnly = true)
    public List<BloodUnit> getAllBloodUnits() {
        return bloodUnitRepository.findAll(Sort.by(Sort.Direction.DESC, "id"));
    }

    @Transactional(readOnly = true)
    public BloodUnit getBloodUnitById(Long id) {
        return findOrThrow(id);
    }

    @Transactional
    public BloodUnit createBloodUnit(BloodUnit payload) {
        BloodUnit unit = new BloodUnit();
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
    public void deleteBloodUnit(Long id) {
        BloodUnit unit = findOrThrow(id);
        String donorId = unit.getDonorId();
        int unitQty = unit.getQuantity() != null ? unit.getQuantity() : 1;
        if (donorId != null && !donorId.trim().isEmpty()) {
            bloodDonorRepository.findByDonorId(donorId.trim()).ifPresent(donor -> {
                donor.setTotalDonations(Math.max(0, donor.getTotalDonations() - unitQty));
                bloodDonorRepository.save(donor);
            });
        }
        bloodUnitRepository.delete(unit);
    }

    private BloodUnit findOrThrow(Long id) {
        return bloodUnitRepository.findById(id)
            .orElseThrow(() -> new ResponseStatusException(NOT_FOUND, "Blood unit not found"));
    }
}
