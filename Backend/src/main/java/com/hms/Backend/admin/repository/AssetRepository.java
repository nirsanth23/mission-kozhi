package com.hms.Backend.admin.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.hms.Backend.admin.model.Asset;

import java.util.Optional;

@Repository
public interface AssetRepository extends JpaRepository<Asset, Long> {
    Optional<Asset> findByAssetId(String assetId);
    Optional<Asset> findByNameIgnoreCase(String name);
    boolean existsByAssetId(String assetId);
    boolean existsByAssetIdAndIdNot(String assetId, Long id);
}
