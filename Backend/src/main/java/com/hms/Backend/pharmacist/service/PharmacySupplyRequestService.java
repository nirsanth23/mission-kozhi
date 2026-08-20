package com.hms.Backend.pharmacist.service;

import com.hms.Backend.admin.model.AdminInventoryMedicine;
import com.hms.Backend.admin.model.AdminNotification;
import com.hms.Backend.admin.model.StockMovement;
import com.hms.Backend.admin.repository.AdminInventoryMedicineRepository;
import com.hms.Backend.admin.repository.AdminNotificationRepository;
import com.hms.Backend.admin.repository.StockMovementRepository;
import com.hms.Backend.admin.service.AdminInventoryMedicineService;
import com.hms.Backend.pharmacist.model.Medicine;
import com.hms.Backend.pharmacist.model.MedicineStock;
import com.hms.Backend.pharmacist.model.PharmacySupplyRequest;
import com.hms.Backend.pharmacist.repository.MedicineRepository;
import com.hms.Backend.pharmacist.repository.MedicineStockRepository;
import com.hms.Backend.pharmacist.repository.PharmacySupplyRequestRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.Random;

@Service
public class PharmacySupplyRequestService {

    @Autowired
    private PharmacySupplyRequestRepository requestRepository;

    @Autowired
    private AdminNotificationRepository adminNotificationRepository;

    @Autowired(required = false)
    private AdminInventoryMedicineService adminInventoryMedicineService;

    @Autowired
    private AdminInventoryMedicineRepository adminMedRepository;

    @Autowired
    private MedicineRepository pharmacyMedicineRepository;

    @Autowired
    private MedicineStockRepository pharmacyStockRepository;

    @Autowired
    private StockMovementRepository stockMovementRepository;

    public List<PharmacySupplyRequest> getAllRequests() {
        return requestRepository.findAllByOrderByRequestedAtDesc();
    }

    public List<PharmacySupplyRequest> getPendingRequests() {
        return requestRepository.findByStatusOrderByRequestedAtDesc("PENDING");
    }

    public Optional<PharmacySupplyRequest> getRequestById(Long id) {
        return requestRepository.findById(id);
    }

    public Optional<PharmacySupplyRequest> getPendingRequestForMedicine(Long medicineId) {
        return requestRepository.findFirstByMedicineIdAndStatusOrderByRequestedAtDesc(medicineId, "PENDING");
    }

    @jakarta.annotation.PostConstruct
    public void normalizeExistingRequestIds() {
        try {
            List<PharmacySupplyRequest> all = requestRepository.findAll();
            for (PharmacySupplyRequest req : all) {
                if (req.getId() != null) {
                    String expectedId = String.format("PR-%04d", req.getId());
                    if (req.getRequestId() == null || !req.getRequestId().equals(expectedId)) {
                        req.setRequestId(expectedId);
                        requestRepository.save(req);
                    }
                }
            }
        } catch (Exception e) {
            System.err.println("Error normalizing existing pharmacy supply request IDs: " + e.getMessage());
        }
    }

    @Transactional
    public PharmacySupplyRequest createRequest(PharmacySupplyRequest request) {
        if (request.getRequestedAt() == null) {
            request.setRequestedAt(LocalDateTime.now());
        }
        request.setStatus("PENDING");

        if (request.getRequestId() == null || request.getRequestId().trim().isEmpty()) {
            request.setRequestId("TEMP-" + System.nanoTime());
        }

        // Save first to get auto-generated primary key ID
        PharmacySupplyRequest saved = requestRepository.save(request);

        // Format requestId exactly matching primary key ID (e.g. PR-0001, PR-0002)
        if (saved.getId() != null) {
            saved.setRequestId(String.format("PR-%04d", saved.getId()));
            saved = requestRepository.save(saved);
        }

        // Notify Admin Portal
        try {
            AdminNotification notif = new AdminNotification();
            notif.setTitle("New Stock Request from Pharmacy");
            notif.setMessage("Pharmacist requested " + saved.getRequestedQuantity() + " units of \"" + saved.getMedicineName() + "\" (Req #" + saved.getRequestId() + ").");
            notif.setType("STOCK_REQUEST");
            notif.setRead(false);
            notif.setCreatedAt(LocalDateTime.now());
            notif.setRelatedUserId(saved.getRequesterId());
            adminNotificationRepository.save(notif);
        } catch (Exception e) {
            System.err.println("Failed to log admin notification for pharmacy supply request: " + e.getMessage());
        }

        return saved;
    }

    @Transactional
    public PharmacySupplyRequest approveRequest(Long id, Integer approvedQuantity, String processedBy) {
        PharmacySupplyRequest request = requestRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Pharmacy supply request not found with ID: " + id));

        int qty = (approvedQuantity != null && approvedQuantity > 0) ? approvedQuantity : (request.getRequestedQuantity() != null ? request.getRequestedQuantity() : 1);
        request.setApprovedQuantity(qty);
        request.setStatus("APPROVED");
        request.setProcessedBy(processedBy != null ? processedBy : "System Administrator");
        request.setProcessedAt(LocalDateTime.now());

        PharmacySupplyRequest saved = requestRepository.save(request);

        // Transfer stock to pharmacy inventory
        try {
            // Find Admin Inventory Medicine by SKU, Name or ID
            AdminInventoryMedicine adminMed = null;
            if (request.getMedicineSku() != null && !request.getMedicineSku().isBlank()) {
                adminMed = adminMedRepository.findBySku(request.getMedicineSku().trim()).orElse(null);
            }
            if (adminMed == null && request.getMedicineName() != null && !request.getMedicineName().isBlank()) {
                adminMed = adminMedRepository.findAll().stream()
                        .filter(m -> m.getName() != null && m.getName().equalsIgnoreCase(request.getMedicineName().trim()))
                        .findFirst()
                        .orElse(null);
            }
            if (adminMed == null && request.getMedicineId() != null) {
                adminMed = adminMedRepository.findById(request.getMedicineId()).orElse(null);
            }

            boolean transferredViaAdmin = false;
            if (adminMed != null && adminInventoryMedicineService != null) {
                int adminStock = adminMed.getStock() != null ? adminMed.getStock() : 0;
                if (adminStock >= qty) {
                    adminInventoryMedicineService.transferStockToPharmacy(adminMed.getId(), qty, processedBy != null ? processedBy : "Admin (Approved Request)");
                    transferredViaAdmin = true;
                } else if (adminStock > 0) {
                    adminInventoryMedicineService.transferStockToPharmacy(adminMed.getId(), adminStock, processedBy != null ? processedBy : "Admin (Approved Request)");
                    int remaining = qty - adminStock;
                    fulfillPharmacyStockDirectly(request, remaining, processedBy);
                    transferredViaAdmin = true;
                }
            }

            if (!transferredViaAdmin) {
                fulfillPharmacyStockDirectly(request, qty, processedBy);
            }
        } catch (Exception ex) {
            System.err.println("Notice: Exception during stock fulfillment for request #" + request.getId() + ": " + ex.getMessage());
            // Fallback direct fulfillment
            try {
                fulfillPharmacyStockDirectly(request, qty, processedBy);
            } catch (Exception directEx) {
                System.err.println("Critical: Fallback direct fulfillment error: " + directEx.getMessage());
            }
        }

        return saved;
    }

    private void fulfillPharmacyStockDirectly(PharmacySupplyRequest request, int qty, String processedBy) {
        if (qty <= 0) return;

        Optional<Medicine> pharmacyMedOpt = Optional.empty();
        if (request.getMedicineId() != null) {
            pharmacyMedOpt = pharmacyMedicineRepository.findById(request.getMedicineId());
        }
        if (pharmacyMedOpt.isEmpty() && request.getMedicineSku() != null && !request.getMedicineSku().isBlank()) {
            pharmacyMedOpt = pharmacyMedicineRepository.findBySku(request.getMedicineSku().trim());
        }
        if (pharmacyMedOpt.isEmpty() && request.getMedicineName() != null) {
            pharmacyMedOpt = pharmacyMedicineRepository.findByNameIgnoreCase(request.getMedicineName().trim());
        }

        Medicine pharmacyMed;
        if (pharmacyMedOpt.isPresent()) {
            pharmacyMed = pharmacyMedOpt.get();
            pharmacyMed.setDeleted(false);
        } else {
            pharmacyMed = new Medicine();
            pharmacyMed.setName(request.getMedicineName() != null ? request.getMedicineName() : "Medicine");
            pharmacyMed.setSku(request.getMedicineSku() != null ? request.getMedicineSku() : ("SKU-" + System.currentTimeMillis()));
            pharmacyMed.setGroup(request.getMedicineGroup() != null ? request.getMedicineGroup() : "General");
            pharmacyMed.setDeleted(false);
        }
        pharmacyMed.setLastUpdated(LocalDateTime.now());
        pharmacyMed = pharmacyMedicineRepository.save(pharmacyMed);

        if (pharmacyMed.getStockBatches() == null) {
            pharmacyMed.setStockBatches(new ArrayList<>());
        }

        int nextBatchNum = pharmacyMed.getStockBatches().size() + 1;
        String batchCode = (pharmacyMed.getSku() != null ? pharmacyMed.getSku() : "BAT") + "-B" + nextBatchNum;

        MedicineStock stockBatch = new MedicineStock();
        stockBatch.setMedicine(pharmacyMed);
        stockBatch.setVendorBatchId(batchCode);
        stockBatch.setQuantity(qty);
        stockBatch.setManufacturingDate(LocalDate.now().toString());
        stockBatch.setExpiryDate(LocalDate.now().plusYears(2).toString());
        stockBatch.setDeleted(false);
        pharmacyStockRepository.save(stockBatch);

        pharmacyMed.getStockBatches().add(stockBatch);
        pharmacyMedicineRepository.save(pharmacyMed);

        // Record stock movement in ledger
        try {
            StockMovement movement = new StockMovement();
            movement.setDateTime(LocalDateTime.now());
            movement.setItem(pharmacyMed.getName());
            movement.setCategory(pharmacyMed.getGroup() != null ? pharmacyMed.getGroup() : "Medicines");
            movement.setBatchNo(batchCode);
            movement.setType("IN");
            movement.setQty(qty);
            movement.setSourceTarget("Admin Stock Approval");
            movement.setUser(processedBy != null ? processedBy : "System Administrator");
            stockMovementRepository.save(movement);
        } catch (Exception ex) {
            System.err.println("Could not record stock movement: " + ex.getMessage());
        }
    }

    @Transactional
    public PharmacySupplyRequest rejectRequest(Long id, String reason, String processedBy) {
        PharmacySupplyRequest request = requestRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Pharmacy supply request not found with ID: " + id));

        request.setStatus("REJECTED");
        request.setAdminRemarks(reason != null ? reason : "Rejected by Administration");
        request.setProcessedBy(processedBy != null ? processedBy : "System Administrator");
        request.setProcessedAt(LocalDateTime.now());

        return requestRepository.save(request);
    }
}
