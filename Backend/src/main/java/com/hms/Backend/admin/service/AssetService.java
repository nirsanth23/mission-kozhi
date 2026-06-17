package com.hms.Backend.admin.service;

import java.util.List;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import static org.springframework.http.HttpStatus.NOT_FOUND;

import com.hms.Backend.admin.model.Asset;
import com.hms.Backend.admin.repository.AssetRepository;

@Service
public class AssetService {

    private final AssetRepository assetRepository;

    public AssetService(AssetRepository assetRepository) {
        this.assetRepository = assetRepository;
    }

    @Transactional(readOnly = true)
    public List<Asset> getAllAssets() {
        return assetRepository.findAll(Sort.by(Sort.Direction.DESC, "id"));
    }

    @Transactional(readOnly = true)
    public Asset getAssetById(Long id) {
        return findOrThrow(id);
    }

    @Transactional
    public Asset createAsset(Asset payload) {
        Asset asset = new Asset();
        asset.setAssetId(payload.getAssetId());
        asset.setName(payload.getName());
        asset.setBadge(payload.getBadge());
        asset.setBadgeType(payload.getBadgeType());
        asset.setSerialNumber(payload.getSerialNumber());
        asset.setCategory(payload.getCategory());
        asset.setPurchaseDate(payload.getPurchaseDate());
        asset.setPurchaseValue(payload.getPurchaseValue());
        asset.setLocation(payload.getLocation());
        asset.setSubLocation(payload.getSubLocation());

        return assetRepository.save(asset);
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
        asset.setLocation(payload.getLocation());
        asset.setSubLocation(payload.getSubLocation());

        return assetRepository.save(asset);
    }

    @Transactional
    public void deleteAsset(Long id) {
        Asset asset = findOrThrow(id);
        assetRepository.delete(asset);
    }

    private Asset findOrThrow(Long id) {
        return assetRepository.findById(id)
            .orElseThrow(() -> new ResponseStatusException(NOT_FOUND, "Asset not found"));
    }
}
