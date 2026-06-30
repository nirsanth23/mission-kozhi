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
import com.hms.Backend.admin.model.DisposalRecord;
import com.hms.Backend.admin.repository.DisposalRecordRepository;

@Service
public class AssetService {

    private final AssetRepository assetRepository;
    private final DisposalRecordRepository disposalRecordRepository;

    public AssetService(AssetRepository assetRepository, DisposalRecordRepository disposalRecordRepository) {
        this.assetRepository = assetRepository;
        this.disposalRecordRepository = disposalRecordRepository;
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
        if (payload.getAssetId() == null || payload.getAssetId().trim().isEmpty()) {
            asset.setAssetId(generateNextAssetId(payload.getCategory()));
        } else {
            asset.setAssetId(payload.getAssetId().trim());
        }
        asset.setName(payload.getName());
        asset.setBadge(payload.getBadge());
        asset.setBadgeType(payload.getBadgeType());
        asset.setSerialNumber(payload.getSerialNumber());
        asset.setCategory(payload.getCategory());
        asset.setPurchaseDate(payload.getPurchaseDate());
        asset.setPurchaseValue(payload.getPurchaseValue());
        if (payload.getCurrentValue() != null) {
            asset.setCurrentValue(payload.getCurrentValue());
        } else {
            asset.setCurrentValue(payload.getPurchaseValue());
        }
        asset.setLocation(payload.getLocation());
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
        return prefix + (maxNum + 1);
    }

    @Transactional
    public Asset updateAsset(Long id, Asset payload) {
        Asset asset = findOrThrow(id);
        
        asset.setAssetId(payload.getAssetId());
        asset.setName(payload.getName());
        asset.setBadge(payload.getBadge());
        asset.setBadgeType(payload.getBadgeType());
        asset.setSerialNumber(payload.getSerialNumber());
        asset.setCategory(payload.getCategory());
        asset.setPurchaseDate(payload.getPurchaseDate());
        asset.setPurchaseValue(payload.getPurchaseValue());
        asset.setCurrentValue(payload.getCurrentValue());
        asset.setLocation(payload.getLocation());
        asset.setSubLocation(payload.getSubLocation());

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
