package com.hms.Backend.admin.controller;

import com.hms.Backend.admin.model.DoctorDutyWard;
import com.hms.Backend.admin.repository.DoctorDutyWardRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequestMapping("/api/admin/doctor-duty/ward")
public class DoctorDutyWardController {

    private final DoctorDutyWardRepository repository;

    public DoctorDutyWardController(DoctorDutyWardRepository repository) {
        this.repository = repository;
    }

    @GetMapping
    public ResponseEntity<List<DoctorDutyWard>> getAllAssignments() {
        return ResponseEntity.ok(repository.findAll());
    }

    @GetMapping("/{unitId}")
    public ResponseEntity<List<DoctorDutyWard>> getByUnitId(@PathVariable String unitId) {
        return ResponseEntity.ok(repository.findByUnitId(unitId));
    }

    @PostMapping
    public ResponseEntity<DoctorDutyWard> saveAssignment(@RequestBody DoctorDutyWard assignment) {
        assignment.setUpdatedAt(LocalDateTime.now());
        DoctorDutyWard saved = repository.save(assignment);
        return ResponseEntity.ok(saved);
    }

    @PostMapping("/batch")
    @Transactional
    public ResponseEntity<List<DoctorDutyWard>> saveBatch(@RequestBody List<DoctorDutyWard> assignments) {
        assignments.forEach(a -> a.setUpdatedAt(LocalDateTime.now()));
        List<DoctorDutyWard> saved = repository.saveAll(assignments);
        return ResponseEntity.ok(saved);
    }

    @DeleteMapping("/{unitId}")
    @Transactional
    public ResponseEntity<Void> deleteByUnitId(@PathVariable String unitId) {
        repository.deleteByUnitId(unitId);
        return ResponseEntity.noContent().build();
    }
}
