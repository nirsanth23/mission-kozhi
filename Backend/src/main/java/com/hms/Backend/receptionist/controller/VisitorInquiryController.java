package com.hms.Backend.receptionist.controller;

import com.hms.Backend.receptionist.model.VisitorInquiry;
import com.hms.Backend.receptionist.service.VisitorInquiryService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/visitor-inquiries")
public class VisitorInquiryController {

    @Autowired
    private VisitorInquiryService service;

    // Retrieve all visitor inquiries
    @GetMapping
    public List<VisitorInquiry> getAllInquiries() {
        return service.getAllInquiries();
    }

    // Get a single inquiry by ID
    @GetMapping("/{id}")
    public ResponseEntity<VisitorInquiry> getInquiryById(@PathVariable Long id) {
        return service.getInquiryById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    // Create a new visitor inquiry
    @PostMapping
    public ResponseEntity<VisitorInquiry> createInquiry(@RequestBody VisitorInquiry inquiry) {
        VisitorInquiry saved = service.saveInquiry(inquiry);
        return ResponseEntity.ok(saved);
    }

    // Update a visitor inquiry
    @PutMapping("/{id}")
    public ResponseEntity<VisitorInquiry> updateInquiry(@PathVariable Long id, @RequestBody VisitorInquiry details) {
        try {
            return ResponseEntity.ok(service.updateInquiry(id, details));
        } catch (RuntimeException e) {
            return ResponseEntity.notFound().build();
        }
    }

    // Patch status only
    @PatchMapping("/{id}/status")
    public ResponseEntity<VisitorInquiry> updateStatus(@PathVariable Long id, @RequestBody Map<String, String> body) {
        try {
            String status = body.get("status");
            return ResponseEntity.ok(service.updateStatus(id, status));
        } catch (RuntimeException e) {
            return ResponseEntity.notFound().build();
        }
    }

    // Get count of all inquiries (for dashboard card)
    @GetMapping("/count")
    public ResponseEntity<Long> getCount() {
        return ResponseEntity.ok(service.countAllInquiries());
    }

    // Delete an inquiry
    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteInquiry(@PathVariable Long id) {
        service.deleteInquiry(id);
        return ResponseEntity.ok().build();
    }
}
