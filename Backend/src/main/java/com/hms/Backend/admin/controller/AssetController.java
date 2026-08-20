package com.hms.Backend.admin.controller;

import java.util.List;

import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.hms.Backend.admin.annotation.Auditable;
import com.hms.Backend.admin.model.Asset;
import com.hms.Backend.admin.model.AssetLog;
import com.hms.Backend.admin.service.AssetService;

@RestController
@RequestMapping("/api/admin/assets")
public class AssetController {

    private final AssetService assetService;

    public AssetController(AssetService assetService) {
        this.assetService = assetService;
    }

    @GetMapping("/logs")
    public List<AssetLog> getAllAssetLogs() {
        return assetService.getAllAssetLogs();
    }

    @PostMapping("/logs")
    public AssetLog createAssetLog(@RequestBody AssetLog log) {
        return assetService.createAssetLog(log);
    }

    @GetMapping
    public List<Asset> getAllAssets() {
        return assetService.getAllAssets();
    }

    @GetMapping("/{id}")
    public Asset getAssetById(@PathVariable Long id) {
        return assetService.getAssetById(id);
    }

    @PostMapping
    @Auditable(action = "CREATE", module = "Assets")
    public Asset createAsset(@RequestBody Asset asset) {
        return assetService.createAsset(asset);
    }

    @PutMapping("/{id}")
    @Auditable(action = "UPDATE", module = "Assets")
    public Asset updateAsset(@PathVariable Long id, @RequestBody Asset asset) {
        return assetService.updateAsset(id, asset);
    }

    @DeleteMapping("/{id}")
    @Auditable(action = "DELETE", module = "Assets")
    public void deleteAsset(@PathVariable Long id, @RequestParam(value = "reason", required = false) String reason) {
        assetService.deleteAsset(id, reason);
    }
}
