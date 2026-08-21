package com.hms.Backend.admin.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import com.hms.Backend.admin.model.DisposalRecord;
import com.hms.Backend.admin.service.DisposalRecordService;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/disposals")
public class DisposalRecordController {

    @Autowired
    private DisposalRecordService disposalRecordService;

    @GetMapping
    public List<DisposalRecord> getAllDisposals() {
        return disposalRecordService.getAllDisposalRecords();
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteDisposal(@PathVariable Long id) {
        disposalRecordService.deleteDisposalRecord(id);
        return ResponseEntity.ok(Map.of("message", "Disposal log permanently deleted"));
    }

    @PostMapping("/{id}/restock")
    public ResponseEntity<?> restockDisposal(@PathVariable Long id) {
        disposalRecordService.restockDisposalRecord(id);
        return ResponseEntity.ok(Map.of("message", "Item successfully restocked to original inventory"));
    }
}

