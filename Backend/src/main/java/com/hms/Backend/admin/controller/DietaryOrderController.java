package com.hms.Backend.admin.controller;

import com.hms.Backend.admin.model.DietaryOrder;
import com.hms.Backend.admin.repository.DietaryOrderRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@RestController
@RequestMapping("/api/admin/dietary")
public class DietaryOrderController {

    @Autowired
    private DietaryOrderRepository dietaryOrderRepository;

    @GetMapping
    public ResponseEntity<List<DietaryOrder>> getDietaryOrders(
            @RequestParam(required = false) String date) {
        LocalDate queryDate = (date != null && !date.isEmpty()) ? LocalDate.parse(date) : LocalDate.now();
        List<DietaryOrder> orders = dietaryOrderRepository.findByOrderDateOrderByWardNameAsc(queryDate);
        return ResponseEntity.ok(orders);
    }

    @PostMapping
    public ResponseEntity<DietaryOrder> saveOrUpdateOrder(@RequestBody DietaryOrder order) {
        if (order.getOrderDate() == null) {
            order.setOrderDate(LocalDate.now());
        }
        Optional<DietaryOrder> existing = dietaryOrderRepository.findByOrderDateAndWardName(order.getOrderDate(), order.getWardName());
        if (existing.isPresent()) {
            DietaryOrder toUpdate = existing.get();
            toUpdate.setBreakfastCount(order.getBreakfastCount());
            toUpdate.setLunchCount(order.getLunchCount());
            toUpdate.setDinnerCount(order.getDinnerCount());
            return ResponseEntity.ok(dietaryOrderRepository.save(toUpdate));
        } else {
            return ResponseEntity.ok(dietaryOrderRepository.save(order));
        }
    }
}
