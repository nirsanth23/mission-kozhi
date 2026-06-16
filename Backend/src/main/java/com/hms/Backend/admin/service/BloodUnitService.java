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

        // Increment donor donation count if valid donor selected
        if (payload.getDonorId() != null && !payload.getDonorId().trim().isEmpty()) {
            bloodDonorRepository.findByDonorId(payload.getDonorId().trim()).ifPresent(donor -> {
                donor.setTotalDonations(donor.getTotalDonations() + 1);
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
            // Decrement old donor
            if (oldDonorId != null && !oldDonorId.trim().isEmpty()) {
                bloodDonorRepository.findByDonorId(oldDonorId.trim()).ifPresent(oldDonor -> {
                    if (oldDonor.getTotalDonations() > 0) {
                        oldDonor.setTotalDonations(oldDonor.getTotalDonations() - 1);
                        bloodDonorRepository.save(oldDonor);
                    }
                });
            }
            // Increment new donor & update lastDonated
            bloodDonorRepository.findByDonorId(newDonorId.trim()).ifPresent(newDonor -> {
                newDonor.setTotalDonations(newDonor.getTotalDonations() + 1);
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
        // If donor is the same but collection date changed
        else if (newDonorId != null && !newDonorId.trim().isEmpty() && newDate != null && !newDate.equals(oldDate)) {
            bloodDonorRepository.findByDonorId(newDonorId.trim()).ifPresent(donor -> {
                try {
                    java.time.format.DateTimeFormatter formatter = java.time.format.DateTimeFormatter.ofPattern("MMM dd, yyyy");
                    donor.setLastDonated(newDate.format(formatter));
                } catch (Exception e) {
                    donor.setLastDonated(newDate.toString());
                }
                bloodDonorRepository.save(donor);
            });
        }

        return bloodUnitRepository.save(unit);
    }

    @Transactional
    public void deleteBloodUnit(Long id) {
        BloodUnit unit = findOrThrow(id);
        String donorId = unit.getDonorId();
        if (donorId != null && !donorId.trim().isEmpty()) {
            bloodDonorRepository.findByDonorId(donorId.trim()).ifPresent(donor -> {
                if (donor.getTotalDonations() > 0) {
                    donor.setTotalDonations(donor.getTotalDonations() - 1);
                    bloodDonorRepository.save(donor);
                }
            });
        }
        bloodUnitRepository.delete(unit);
    }

    private BloodUnit findOrThrow(Long id) {
        return bloodUnitRepository.findById(id)
            .orElseThrow(() -> new ResponseStatusException(NOT_FOUND, "Blood unit not found"));
    }
}
