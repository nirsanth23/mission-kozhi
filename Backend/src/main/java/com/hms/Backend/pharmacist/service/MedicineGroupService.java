package com.hms.Backend.pharmacist.service;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.hms.Backend.pharmacist.model.MedicineGroup;
import com.hms.Backend.pharmacist.repository.MedicineGroupRepository;

@Service
public class MedicineGroupService {

    @Autowired
    private MedicineGroupRepository medicineGroupRepository;

    public MedicineGroup createGroup(MedicineGroup group) {
        return medicineGroupRepository.save(group);
    }

    public List<MedicineGroup> getAllGroups() {
        return medicineGroupRepository.findAll();
    }

    public MedicineGroup getGroupById(Long id) {
        return medicineGroupRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Medicine group not found"));
    }

    public MedicineGroup updateGroup(Long id, MedicineGroup payload) {
        MedicineGroup existing = medicineGroupRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Medicine group not found"));

        existing.setGroupName(payload.getGroupName());
        existing.setDescription(payload.getDescription());

        return medicineGroupRepository.save(existing);
    }

    public void deleteGroup(Long id) {
        if (!medicineGroupRepository.existsById(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Medicine group not found");
        }
        medicineGroupRepository.deleteById(id);
    }
}
