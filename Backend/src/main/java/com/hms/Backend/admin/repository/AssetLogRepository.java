package com.hms.Backend.admin.repository;

import com.hms.Backend.admin.model.AssetLog;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AssetLogRepository extends JpaRepository<AssetLog, Long> {
    List<AssetLog> findAllByOrderByCreatedAtDesc();
    List<AssetLog> findByAssetIdOrderByCreatedAtDesc(String assetId);
}
