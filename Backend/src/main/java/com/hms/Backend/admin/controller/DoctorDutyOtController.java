package com.hms.Backend.admin.controller;

import com.hms.Backend.admin.model.DoctorDutyOt;
import com.hms.Backend.admin.repository.DoctorDutyOtRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequestMapping("/api/admin/doctor-duty/ot")
public class DoctorDutyOtController {

    private final DoctorDutyOtRepository repository;

    public DoctorDutyOtController(DoctorDutyOtRepository repository) {
        this.repository = repository;
    }

    @GetMapping
    public ResponseEntity<List<DoctorDutyOt>> getAllAssignments() {
        return ResponseEntity.ok(repository.findAll());
    }

    @GetMapping("/{unitName}")
    public ResponseEntity<List<DoctorDutyOt>> getByUnitName(@PathVariable String unitName) {
        return ResponseEntity.ok(repository.findByUnitName(unitName));
    }

    @PostMapping
    public ResponseEntity<DoctorDutyOt> saveAssignment(@RequestBody DoctorDutyOt assignment) {
        assignment.setUpdatedAt(LocalDateTime.now());
        DoctorDutyOt saved = repository.save(assignment);
        return ResponseEntity.ok(saved);
    }

    @PostMapping("/batch")
    @Transactional
    public ResponseEntity<List<DoctorDutyOt>> saveBatch(@RequestBody List<DoctorDutyOt> assignments) {
        assignments.forEach(a -> a.setUpdatedAt(LocalDateTime.now()));
        List<DoctorDutyOt> saved = repository.saveAll(assignments);
        return ResponseEntity.ok(saved);
    }

    @DeleteMapping("/{unitName}")
    @Transactional
    public ResponseEntity<Void> deleteByUnitName(@PathVariable String unitName) {
        repository.deleteByUnitName(unitName);
        return ResponseEntity.noContent().build();
    }
}
