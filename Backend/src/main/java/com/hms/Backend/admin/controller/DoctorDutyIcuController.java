package com.hms.Backend.admin.controller;

import com.hms.Backend.admin.model.DoctorDutyIcu;
import com.hms.Backend.admin.repository.DoctorDutyIcuRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequestMapping("/api/admin/doctor-duty/icu")
public class DoctorDutyIcuController {

    private final DoctorDutyIcuRepository repository;

    public DoctorDutyIcuController(DoctorDutyIcuRepository repository) {
        this.repository = repository;
    }

    @GetMapping
    public ResponseEntity<List<DoctorDutyIcu>> getAllAssignments() {
        return ResponseEntity.ok(repository.findAll());
    }

    @GetMapping("/{unitName}")
    public ResponseEntity<List<DoctorDutyIcu>> getByUnitName(@PathVariable String unitName) {
        return ResponseEntity.ok(repository.findByUnitName(unitName));
    }

    @PostMapping
    public ResponseEntity<DoctorDutyIcu> saveAssignment(@RequestBody DoctorDutyIcu assignment) {
        assignment.setUpdatedAt(LocalDateTime.now());
        DoctorDutyIcu saved = repository.save(assignment);
        return ResponseEntity.ok(saved);
    }

    @PostMapping("/batch")
    @Transactional
    public ResponseEntity<List<DoctorDutyIcu>> saveBatch(@RequestBody List<DoctorDutyIcu> assignments) {
        assignments.forEach(a -> a.setUpdatedAt(LocalDateTime.now()));
        List<DoctorDutyIcu> saved = repository.saveAll(assignments);
        return ResponseEntity.ok(saved);
    }

    @DeleteMapping("/{unitName}")
    @Transactional
    public ResponseEntity<Void> deleteByUnitName(@PathVariable String unitName) {
        repository.deleteByUnitName(unitName);
        return ResponseEntity.noContent().build();
    }
}
