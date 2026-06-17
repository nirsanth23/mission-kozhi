package com.hms.Backend.receptionist.service;

import com.hms.Backend.receptionist.model.InventoryItem;
import com.hms.Backend.receptionist.repository.InventoryRepository;
import com.hms.Backend.receptionist.repository.RequisitionRepository;
import com.hms.Backend.receptionist.repository.StockMovementRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import jakarta.annotation.PostConstruct;
import java.util.List;

@Service
public class InventoryService {

    @Autowired
    private InventoryRepository inventoryRepository;

    @Autowired
    private RequisitionRepository requisitionRepository;

    @Autowired
    private StockMovementRepository stockMovementRepository;

    @PostConstruct
    public void seedData() {
        if (inventoryRepository.count() == 0) {
            // Seed inventory items
            inventoryRepository.save(new InventoryItem(null, "Insulin Aspart (Novolog)", "LOT-2024-I1", "05 Dec 2025", 12, "Insulin", 50, "LOW STOCK"));
            inventoryRepository.save(new InventoryItem(null, "Surgical Gloves (Size 7)", "LOT-2024-G7", "18 Jun 2026", 400, "Gloves", 100, "NEAR EXPIRY"));
            inventoryRepository.save(new InventoryItem(null, "Amoxicillin 500mg", "LOT-2024-X4", "12 Oct 2025", 4500, "Antibiotics", 100, "STABLE"));
            inventoryRepository.save(new InventoryItem(null, "Normal Saline Bags", "LOT-2023-Z1", "22 Feb 2024", 120, "IV Fluids", 150, "NEAR EXPIRY"));
            inventoryRepository.save(new InventoryItem(null, "Heparin Injection", "LOT-2024-M9", "15 Jun 2026", 800, "Injections", 200, "STABLE"));
            inventoryRepository.save(new InventoryItem(null, "Propofol (20ml)", "LOT-2024-K2", "30 Nov 2024", 45, "Anesthetics", 50, "RESTOCK SOON"));
        }

        if (requisitionRepository.count() == 0) {
            // Seed requisitions
            requisitionRepository.save(new InventoryItem.Requisition(null, "#RQ-8821", "Adrenaline 1mg Injection", "50 Units", "ER / Trauma", "PENDING", null));
            requisitionRepository.save(new InventoryItem.Requisition(null, "#RQ-8819", "Saline Solution 500ml", "200 Units", "General Ward", "APPROVED", null));
            requisitionRepository.save(new InventoryItem.Requisition(null, "#RQ-8790", "Latex Catheters", "30 Units", "Urology", "REJECTED", null));
        }

        if (stockMovementRepository.count() == 0) {
            // Seed stock movements
            stockMovementRepository.save(new InventoryItem.StockMovement(null, "Stock-In", "Morphine Sulfate", "Main Whse", "Ward 4A", null));
            stockMovementRepository.save(new InventoryItem.StockMovement(null, "Transfer", "PPE Kits (x50)", "Central", "ER Unit", null));
        }
    }

    public List<InventoryItem> getAllInventoryItems() {
        return inventoryRepository.findAll();
    }

    public List<InventoryItem.Requisition> getAllRequisitions() {
        return requisitionRepository.findAllByOrderByCreatedAtDesc();
    }

    public List<InventoryItem.StockMovement> getAllStockMovements() {
        return stockMovementRepository.findAllByOrderByCreatedAtDesc();
    }

    @Transactional
    public InventoryItem.Requisition createRequisition(InventoryItem.Requisition requisition) {
        if (requisition.getItemIdString() == null || requisition.getItemIdString().isEmpty()) {
            int randomNum = (int) (Math.random() * 9000) + 1000;
            requisition.setItemIdString("#RQ-" + randomNum);
        }
        requisition.setStatus("PENDING");
        InventoryItem.Requisition saved = requisitionRepository.save(requisition);

        // Also log a stock movement for this request creation
        stockMovementRepository.save(new InventoryItem.StockMovement(
                null, 
                "Requisition", 
                requisition.getItemName(), 
                requisition.getDepartment(), 
                "Pending Approval", 
                null
        ));

        return saved;
    }
}
