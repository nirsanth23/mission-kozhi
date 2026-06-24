package com.hms.Backend.admin.service;

import java.util.List;
import java.util.Random;

import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.hms.Backend.admin.model.BloodDonor;
import com.hms.Backend.admin.repository.BloodDonorRepository;

@Service
public class BloodDonorService {

    private final BloodDonorRepository bloodDonorRepository;

    public BloodDonorService(BloodDonorRepository bloodDonorRepository) {
        this.bloodDonorRepository = bloodDonorRepository;
    }

    @Transactional(readOnly = true)
    public List<BloodDonor> getAllDonors() {
        return bloodDonorRepository.findAll(Sort.by(Sort.Direction.DESC, "id"));
    }

    @Transactional
    public BloodDonor createDonor(BloodDonor payload) {
        BloodDonor donor = new BloodDonor();
        
        String generatedId = generateUniqueDonorId();
        
        donor.setDonorId(generatedId);
        donor.setName(payload.getName());
        donor.setNationalId(payload.getNationalId());
        donor.setDateOfBirth(payload.getDateOfBirth());
        donor.setPhone(payload.getPhone());
        donor.setBloodGroup(payload.getBloodGroup());
        donor.setDonorType(payload.getDonorType());
        
        donor.setTotalDonations(payload.getTotalDonations() != null ? payload.getTotalDonations() : 0);
        donor.setStatus(payload.getStatus() != null ? payload.getStatus() : "Eligible");
        donor.setLastDonated(payload.getLastDonated() != null ? payload.getLastDonated() : "Never");
        
        return bloodDonorRepository.save(donor);
    }

    @Transactional
    public void seedDonors() {
        if (bloodDonorRepository.count() == 0) {
            seedDonor("DNR-1041", "Amara Perera", "199423456789", "1994-05-12", "071-234-5678", "O+", "Voluntary", 6, "Eligible", "Oct 10, 2023");
            seedDonor("DNR-1038", "Kasun Fernando", "198909876543", "1989-09-28", "077-890-1234", "A-", "Exchange", 3, "Deferred", "Sep 28, 2023");
            seedDonor("DNR-1035", "Nisha Jayasinghe", "199656789012", "1996-08-15", "076-567-8901", "B+", "Voluntary", 9, "Eligible", "Aug 15, 2023");
            seedDonor("DNR-1030", "Rohan De Silva", "198212345678", "1982-07-02", "070-123-4567", "AB+", "Directed", 2, "Ineligible", "Jul 02, 2023");
        }
    }

    private void seedDonor(String donorId, String name, String nationalId, String dob, String phone, String group, String type, int donations, String status, String lastDonated) {
        BloodDonor donor = new BloodDonor();
        donor.setDonorId(donorId);
        donor.setName(name);
        donor.setNationalId(nationalId);
        donor.setDateOfBirth(dob);
        donor.setPhone(phone);
        donor.setBloodGroup(group);
        donor.setDonorType(type);
        donor.setTotalDonations(donations);
        donor.setStatus(status);
        donor.setLastDonated(lastDonated);
        bloodDonorRepository.save(donor);
    }

    private String generateUniqueDonorId() {
        Random rand = new Random();
        while (true) {
            int randomNum = 1000 + rand.nextInt(9000);
            String id = "DNR-" + randomNum;
            if (bloodDonorRepository.findByDonorId(id).isEmpty()) {
                return id;
            }
        }
    }

    @Transactional
    public BloodDonor updateDonor(Long id, BloodDonor payload) {
        BloodDonor donor = findOrThrow(id);
        donor.setName(payload.getName());
        donor.setNationalId(payload.getNationalId());
        donor.setDateOfBirth(payload.getDateOfBirth());
        donor.setPhone(payload.getPhone());
        donor.setBloodGroup(payload.getBloodGroup());
        donor.setDonorType(payload.getDonorType());
        if (payload.getStatus() != null) {
            donor.setStatus(payload.getStatus());
        }
        if (payload.getTotalDonations() != null) {
            donor.setTotalDonations(payload.getTotalDonations());
        }
        if (payload.getLastDonated() != null) {
            donor.setLastDonated(payload.getLastDonated());
        }
        return bloodDonorRepository.save(donor);
    }

    @Transactional
    public void deleteDonor(Long id) {
        BloodDonor donor = findOrThrow(id);
        bloodDonorRepository.delete(donor);
    }

    private BloodDonor findOrThrow(Long id) {
        return bloodDonorRepository.findById(id)
            .orElseThrow(() -> new org.springframework.web.server.ResponseStatusException(
                org.springframework.http.HttpStatus.NOT_FOUND, "Donor not found"));
    }
}
