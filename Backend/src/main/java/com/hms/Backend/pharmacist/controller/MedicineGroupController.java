package com.hms.Backend.pharmacist.controller;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.hms.Backend.pharmacist.model.MedicineGroup;
import com.hms.Backend.pharmacist.dto.MedicineGroupDto;
import com.hms.Backend.pharmacist.service.MedicineGroupService;

@RestController
@RequestMapping("/api/medicine-groups")

public class MedicineGroupController {

    @Autowired
    private MedicineGroupService medicineGroupService;

    @PostMapping
    public MedicineGroupDto createGroup(@RequestBody MedicineGroupDto dto) {
        MedicineGroup group = new MedicineGroup();
        group.setGroupName(dto.getGroupName());
        group.setDescription(dto.getDescription());
        MedicineGroup saved = medicineGroupService.createGroup(group);
        MedicineGroupDto out = new MedicineGroupDto();
        out.setId(saved.getId());
        out.setGroupName(saved.getGroupName());
        out.setDescription(saved.getDescription());
        return out;
    }

    @GetMapping
    public List<MedicineGroupDto> getAllGroups() {
        List<MedicineGroup> groups = medicineGroupService.getAllGroups();
        List<MedicineGroupDto> out = new java.util.ArrayList<>();
        for (MedicineGroup g : groups) {
            MedicineGroupDto d = new MedicineGroupDto();
            d.setId(g.getId());
            d.setGroupName(g.getGroupName());
            d.setDescription(g.getDescription());
            out.add(d);
        }
        return out;
    }

    @GetMapping("/{id}")
    public MedicineGroupDto getGroup(@PathVariable Long id) {
        MedicineGroup g = medicineGroupService.getGroupById(id);
        MedicineGroupDto d = new MedicineGroupDto();
        d.setId(g.getId());
        d.setGroupName(g.getGroupName());
        d.setDescription(g.getDescription());
        return d;
    }

    @PutMapping("/{id}")
    public MedicineGroupDto updateGroup(@PathVariable Long id, @RequestBody MedicineGroupDto dto) {
        MedicineGroup payload = new MedicineGroup();
        payload.setGroupName(dto.getGroupName());
        payload.setDescription(dto.getDescription());
        MedicineGroup saved = medicineGroupService.updateGroup(id, payload);
        MedicineGroupDto out = new MedicineGroupDto();
        out.setId(saved.getId());
        out.setGroupName(saved.getGroupName());
        out.setDescription(saved.getDescription());
        return out;
    }

    @DeleteMapping("/{id}")
    public void deleteGroup(@PathVariable Long id) {
        medicineGroupService.deleteGroup(id);
    }
}

