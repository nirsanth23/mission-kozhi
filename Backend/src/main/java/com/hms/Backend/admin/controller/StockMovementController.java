package com.hms.Backend.admin.controller;

import com.hms.Backend.admin.model.StockMovement;
import com.hms.Backend.admin.repository.StockMovementRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin/stock-movements")
@RequiredArgsConstructor
public class StockMovementController {

    private final StockMovementRepository stockMovementRepository;

    @GetMapping
    public ResponseEntity<List<StockMovement>> getAllMovements() {
        return ResponseEntity.ok(stockMovementRepository.findAllByOrderByDateTimeDesc());
    }

    @PostMapping
    public ResponseEntity<StockMovement> createMovement(@RequestBody StockMovement stockMovement) {
        if (stockMovement.getDateTime() == null) {
            stockMovement.setDateTime(java.time.LocalDateTime.now());
        }
        StockMovement saved = stockMovementRepository.save(stockMovement);
        return ResponseEntity.ok(saved);
    }
}
