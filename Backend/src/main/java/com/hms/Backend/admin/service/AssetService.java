package com.hms.Backend.admin.service;

import java.util.List;
import java.time.LocalDateTime;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.security.core.context.SecurityContextHolder;
import static org.springframework.http.HttpStatus.NOT_FOUND;

import com.hms.Backend.admin.model.Asset;
import com.hms.Backend.admin.repository.AssetRepository;
import com.hms.Backend.admin.model.AssetLog;
import com.hms.Backend.admin.repository.AssetLogRepository;
import com.hms.Backend.admin.model.DisposalRecord;
import com.hms.Backend.admin.repository.DisposalRecordRepository;
import jakarta.annotation.PostConstruct;

@Service
public class AssetService {

    private final AssetRepository assetRepository;
    private final DisposalRecordRepository disposalRecordRepository;
    private final AssetLogRepository assetLogRepository;

    public AssetService(AssetRepository assetRepository, 
                        DisposalRecordRepository disposalRecordRepository,
                        AssetLogRepository assetLogRepository) {
        this.assetRepository = assetRepository;
        this.disposalRecordRepository = disposalRecordRepository;
        this.assetLogRepository = assetLogRepository;
    }

    @PostConstruct
    public void seedInitialLogsIfEmpty() {
        try {
            if (assetLogRepository.count() == 0) {
                AssetLog log1 = new AssetLog();
                log1.setAssetId("AST-EQU-1");
                log1.setAssetName("MRI Scanner G-500");
                log1.setActionType("RELOCATION");
                log1.setMessage("MRI Scanner G-500 moved to Radiology Dept. by Admin Sarah J.");
                log1.setPerformedBy("Admin Sarah J.");
                log1.setTimeDisplay("10:45 AM");
                log1.setCreatedAt(LocalDateTime.now().minusHours(2));

                AssetLog log2 = new AssetLog();
                log2.setAssetId("AST-EQU-2");
                log2.setAssetName("CT Scanner 128-Slice");
                log2.setActionType("MAINTENANCE");
                log2.setMessage("CT Scanner 128-Slice marked Under Maintenance by Engineer Dave M.");
                log2.setPerformedBy("Engineer Dave M.");
                log2.setTimeDisplay("09:30 AM");
                log2.setCreatedAt(LocalDateTime.now().minusHours(4));

                AssetLog log3 = new AssetLog();
                log3.setAssetId("AST-EQU-3");
                log3.setAssetName("Ventilator V-900");
                log3.setActionType("MAINTENANCE");
                log3.setMessage("Ventilator V-900 calibration completed by BioMed Team.");
                log3.setPerformedBy("BioMed Team");
                log3.setTimeDisplay("Yesterday");
                log3.setCreatedAt(LocalDateTime.now().minusDays(1));

                createAssetLog(log1);
                createAssetLog(log2);
                createAssetLog(log3);
            } else {
                normalizeExistingAssetLogIds();
            }
        } catch (Exception ex) {
            System.err.println("Failed to seed initial asset logs: " + ex.getMessage());
        }
    }

    private void normalizeExistingAssetLogIds() {
        List<AssetLog> logs = assetLogRepository.findAll();
        for (AssetLog l : logs) {
            String suffix = extractSuffix(l);
            String targetId = String.format("LOG-%04d-%s", l.getId(), suffix);
            if (!targetId.equals(l.getLogId())) {
                l.setLogId(targetId);
                assetLogRepository.save(l);
            }
        }
    }

    private String extractSuffix(AssetLog log) {
        if (log.getLogId() != null && log.getLogId().contains("-")) {
            String[] parts = log.getLogId().split("-");
            String last = parts[parts.length - 1].trim().toUpperCase();
            if (List.of("ADD", "EDT", "MNT", "DEL", "RV", "ERR", "AST").contains(last)) {
                return last;
            }
        }
        if (log.getActionType() != null) {
            String act = log.getActionType().trim().toUpperCase();
            if (act.contains("CREATE") || act.contains("ADD")) return "ADD";
            if (act.contains("UPDATE") || act.contains("EDIT")) return "EDT";
            if (act.contains("DELETE") || act.contains("DISPOSE")) return "DEL";
            if (act.contains("MAINT")) return "MNT";
            if (act.contains("RELOC") || act.contains("MOVE")) return "RV";
            if (act.contains("ERR") || act.contains("MAL")) return "ERR";
        }
        return "AST";
    }

    @Transactional(readOnly = true)
    public List<AssetLog> getAllAssetLogs() {
        return assetLogRepository.findAllByOrderByCreatedAtDesc();
    }

    @Transactional
    public AssetLog createAssetLog(AssetLog log) {
        if (log.getCreatedAt() == null) {
            log.setCreatedAt(LocalDateTime.now());
        }
        if (log.getPerformedBy() == null || log.getPerformedBy().trim().isEmpty()) {
            log.setPerformedBy(getCurrentUsername());
        }
        if (log.getTimeDisplay() == null || log.getTimeDisplay().trim().isEmpty()) {
            java.time.format.DateTimeFormatter dtf = java.time.format.DateTimeFormatter.ofPattern("hh:mm a");
            log.setTimeDisplay(LocalDateTime.now().format(dtf));
        }

        String suffix = extractSuffix(log);
        if (log.getLogId() == null || log.getLogId().trim().isEmpty()) {
            log.setLogId("LOG-TEMP-" + suffix);
        }

        AssetLog saved = assetLogRepository.save(log);
        String finalLogId = String.format("LOG-%04d-%s", saved.getId(), suffix);
        saved.setLogId(finalLogId);
        return assetLogRepository.save(saved);
    }

    @Transactional(readOnly = true)
    public List<Asset> getAllAssets() {
        return assetRepository.findAll(Sort.by(Sort.Direction.DESC, "id")).stream()
            .filter(asset -> asset.getDeleted() == null || !asset.getDeleted())
            .toList();
    }

    @Transactional(readOnly = true)
    public Asset getAssetById(Long id) {
        return findOrThrow(id);
    }

    @Transactional
    public Asset createAsset(Asset payload) {
        Asset asset = new Asset();
        String requestedId = payload.getAssetId() != null ? payload.getAssetId().trim() : "";
        if (requestedId.isEmpty() || assetRepository.existsByAssetId(requestedId)) {
            asset.setAssetId(generateNextAssetId(payload.getCategory()));
        } else {
            asset.setAssetId(requestedId);
        }
        asset.setName(payload.getName());
        asset.setBadge(payload.getBadge() != null ? payload.getBadge() : "STANDARD");
        asset.setBadgeType(payload.getBadgeType() != null ? payload.getBadgeType() : "standard");
        asset.setSerialNumber(payload.getSerialNumber() != null && !payload.getSerialNumber().trim().isEmpty() 
            ? payload.getSerialNumber().trim() 
            : "SN-" + (System.currentTimeMillis() % 1000000));
        asset.setCategory(payload.getCategory() != null ? payload.getCategory() : "Clinical Equipment");
        asset.setPurchaseDate(payload.getPurchaseDate() != null ? payload.getPurchaseDate() : java.time.LocalDate.now());
        asset.setPurchaseValue(payload.getPurchaseValue() != null ? payload.getPurchaseValue() : java.math.BigDecimal.ZERO);
        if (payload.getCurrentValue() != null) {
            asset.setCurrentValue(payload.getCurrentValue());
        } else {
            asset.setCurrentValue(asset.getPurchaseValue());
        }
        asset.setLocation(payload.getLocation() != null ? payload.getLocation() : "General Hospital");
        asset.setSubLocation(payload.getSubLocation());

        return assetRepository.save(asset);
    }

    public String getCategoryCode(String categoryName) {
        if (categoryName == null || categoryName.trim().isEmpty()) return "GEN";
        String cat = categoryName.trim().toLowerCase();
        if (cat.contains("equipment")) return "EQU";
        if (cat.contains("furniture")) return "FUR";
        if (cat.contains("facility")) return "FAC";
        if (cat.contains("it") || cat.contains("hardware")) return "ITH";
        String clean = categoryName.replaceAll("[^a-zA-Z]", "").toUpperCase();
        return clean.length() >= 3 ? clean.substring(0, 3) : "GEN";
    }

    public String generateNextAssetId(String categoryName) {
        String code = getCategoryCode(categoryName);
        String prefix = "AST-" + code + "-";
        List<Asset> all = assetRepository.findAll();
        long maxNum = 0;
        for (Asset a : all) {
            if (a.getAssetId() != null && a.getAssetId().toUpperCase().startsWith(prefix)) {
                String suffix = a.getAssetId().substring(prefix.length());
                try {
                    long num = Long.parseLong(suffix);
                    if (num > maxNum) maxNum = num;
                } catch (Exception ignored) {}
            }
        }
        String candidate = prefix + (maxNum + 1);
        long counter = maxNum + 1;
        while (assetRepository.existsByAssetId(candidate)) {
            counter++;
            candidate = prefix + counter;
        }
        return candidate;
    }

    @Transactional
    public Asset updateAsset(Long id, Asset payload) {
        Asset asset = findOrThrow(id);
        
        if (payload.getAssetId() != null && !payload.getAssetId().trim().isEmpty()) {
            String requestedId = payload.getAssetId().trim();
            if (!requestedId.equals(asset.getAssetId()) && !assetRepository.existsByAssetIdAndIdNot(requestedId, id)) {
                asset.setAssetId(requestedId);
            }
        }
        if (payload.getName() != null) asset.setName(payload.getName());
        if (payload.getBadge() != null) asset.setBadge(payload.getBadge());
        if (payload.getBadgeType() != null) asset.setBadgeType(payload.getBadgeType());
        if (payload.getSerialNumber() != null) asset.setSerialNumber(payload.getSerialNumber());
        if (payload.getCategory() != null) asset.setCategory(payload.getCategory());
        if (payload.getPurchaseDate() != null) asset.setPurchaseDate(payload.getPurchaseDate());
        if (payload.getPurchaseValue() != null) asset.setPurchaseValue(payload.getPurchaseValue());
        if (payload.getCurrentValue() != null) asset.setCurrentValue(payload.getCurrentValue());
        if (payload.getLocation() != null) asset.setLocation(payload.getLocation());
        if (payload.getSubLocation() != null) asset.setSubLocation(payload.getSubLocation());

        return assetRepository.save(asset);
    }

    @Transactional
    public void deleteAsset(Long id, String reason) {
        Asset asset = findOrThrow(id);
        asset.setDeleted(true);
        assetRepository.save(asset);

        DisposalRecord record = new DisposalRecord();
        record.setRecordType("ASSET");
        record.setOriginalId(asset.getId());
        record.setReferenceCode(asset.getAssetId());
        record.setItemName(asset.getName());
        record.setReason(reason != null && !reason.trim().isEmpty() ? reason : "Decommissioned");
        record.setDetails("SerialNumber: " + asset.getSerialNumber() + ", Category: " + asset.getCategory() + ", Value: " + asset.getPurchaseValue() + ", Location: " + asset.getLocation() + (asset.getSubLocation() != null ? " (" + asset.getSubLocation() + ")" : ""));
        record.setDisposedAt(LocalDateTime.now());
        record.setDisposedBy(getCurrentUsername());
        disposalRecordRepository.save(record);
    }

    private Asset findOrThrow(Long id) {
        return assetRepository.findById(id)
            .filter(asset -> asset.getDeleted() == null || !asset.getDeleted())
            .orElseThrow(() -> new ResponseStatusException(NOT_FOUND, "Asset not found"));
    }

    private String getCurrentUsername() {
        try {
            var auth = SecurityContextHolder.getContext().getAuthentication();
            if (auth != null) {
                return auth.getName();
            }
        } catch (Exception e) {
            // Ignored
        }
        return "System";
    }
}
