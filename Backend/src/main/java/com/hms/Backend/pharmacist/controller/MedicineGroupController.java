package com.hms.Backend.pharmacist.controller;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;

import com.hms.Backend.pharmacist.model.MedicineGroup;
import com.hms.Backend.pharmacist.repository.MedicineGroupRepository;

@CrossOrigin(origins = {"http://localhost:5173", "http://localhost:5174"})
@RestController
@RequestMapping("/medicine-groups")

public class MedicineGroupController {

        @Autowired
    private MedicineGroupRepository repository;

    @PostMapping
    public MedicineGroup createGroup(@RequestBody MedicineGroup group){
        return repository.save(group);
    }

    @GetMapping
    public List<MedicineGroup> getAllGroups() {
        return repository.findAll();
    }

    @PutMapping("/{id}")
    public MedicineGroup updateGroup(@PathVariable Long id, @RequestBody MedicineGroup payload) {
        MedicineGroup existing = repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Medicine group not found"));

        existing.setGroupName(payload.getGroupName());
        existing.setDescription(payload.getDescription());

        return repository.save(existing);
    }

    @DeleteMapping("/{id}")
    public void deleteGroup(@PathVariable Long id) {
        if (!repository.existsById(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Medicine group not found");
        }
        repository.deleteById(id);
    }
    
}
