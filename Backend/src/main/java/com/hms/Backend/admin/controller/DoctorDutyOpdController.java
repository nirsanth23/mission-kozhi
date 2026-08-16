package com.hms.Backend.admin.controller;

import com.hms.Backend.admin.model.DoctorDutyOpd;
import com.hms.Backend.admin.repository.DoctorDutyOpdRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequestMapping("/api/admin/doctor-duty/opd")
public class DoctorDutyOpdController {

    private final DoctorDutyOpdRepository repository;

    public DoctorDutyOpdController(DoctorDutyOpdRepository repository) {
        this.repository = repository;
    }

    @GetMapping
    public ResponseEntity<List<DoctorDutyOpd>> getAllAssignments() {
        return ResponseEntity.ok(repository.findAll());
    }

    @GetMapping("/{unitName}")
    public ResponseEntity<List<DoctorDutyOpd>> getByUnitName(@PathVariable String unitName) {
        return ResponseEntity.ok(repository.findByUnitName(unitName));
    }

    @PostMapping
    public ResponseEntity<DoctorDutyOpd> saveAssignment(@RequestBody DoctorDutyOpd assignment) {
        assignment.setUpdatedAt(LocalDateTime.now());
        DoctorDutyOpd saved = repository.save(assignment);
        return ResponseEntity.ok(saved);
    }

    @PostMapping("/batch")
    @Transactional
    public ResponseEntity<List<DoctorDutyOpd>> saveBatch(@RequestBody List<DoctorDutyOpd> assignments) {
        assignments.forEach(a -> a.setUpdatedAt(LocalDateTime.now()));
        List<DoctorDutyOpd> saved = repository.saveAll(assignments);
        return ResponseEntity.ok(saved);
    }

    @DeleteMapping("/{unitName}")
    @Transactional
    public ResponseEntity<Void> deleteByUnitName(@PathVariable String unitName) {
        repository.deleteByUnitName(unitName);
        return ResponseEntity.noContent().build();
    }
}
