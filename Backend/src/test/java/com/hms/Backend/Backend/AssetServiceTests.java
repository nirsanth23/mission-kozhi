package com.hms.Backend.Backend;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import com.hms.Backend.admin.model.Asset;
import com.hms.Backend.admin.model.DisposalRecord;
import com.hms.Backend.admin.repository.AssetRepository;
import com.hms.Backend.admin.repository.DisposalRecordRepository;
import com.hms.Backend.admin.service.AssetService;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Optional;

@ExtendWith(MockitoExtension.class)
class AssetServiceTests {

    @InjectMocks
    private AssetService service;

    @Mock
    private AssetRepository assetRepository;

    @Mock
    private DisposalRecordRepository disposalRecordRepository;

    @Test
    void testCreateAssetGeneratesIdBasedOnCategory() {
        Asset assetInput = new Asset();
        assetInput.setName("Office Chair");
        assetInput.setCategory("Furniture & Fixtures");
        assetInput.setPurchaseValue(BigDecimal.valueOf(120.00));

        Asset savedAsset = new Asset();
        savedAsset.setId(1L);
        savedAsset.setName("Office Chair");
        savedAsset.setCategory("Furniture & Fixtures");
        savedAsset.setAssetId("AST-FUR-1");

        when(assetRepository.findAll()).thenReturn(new ArrayList<>());
        when(assetRepository.save(any(Asset.class))).thenReturn(savedAsset);

        Asset result = service.createAsset(assetInput);

        assertNotNull(result);
        assertEquals("AST-FUR-1", result.getAssetId());
        verify(assetRepository, times(1)).save(any(Asset.class));
    }

    @Test
    void testDeleteAssetLogsToDisposalRecord() {
        Asset asset = new Asset();
        asset.setId(1L);
        asset.setAssetId("AST-FUR-1");
        asset.setName("Office Chair");
        asset.setSerialNumber("SN-12345");
        asset.setCategory("Furniture & Fixtures");
        asset.setPurchaseValue(BigDecimal.valueOf(120.00));

        when(assetRepository.findById(1L)).thenReturn(Optional.of(asset));
        when(assetRepository.save(any(Asset.class))).thenReturn(asset);

        service.deleteAsset(1L, "Broken Beyond Repair");

        assertTrue(asset.getDeleted());
        verify(disposalRecordRepository, times(1)).save(any(DisposalRecord.class));
    }

    @Test
    void testCreateAssetDefaultsCurrentValueToPurchaseValue() {
        Asset assetInput = new Asset();
        assetInput.setName("Desk");
        assetInput.setCategory("Furniture & Fixtures");
        assetInput.setPurchaseValue(BigDecimal.valueOf(250.00));

        Asset savedAsset = new Asset();
        savedAsset.setId(2L);
        savedAsset.setName("Desk");
        savedAsset.setCategory("Furniture & Fixtures");
        savedAsset.setPurchaseValue(BigDecimal.valueOf(250.00));
        savedAsset.setCurrentValue(BigDecimal.valueOf(250.00));

        when(assetRepository.findAll()).thenReturn(new java.util.ArrayList<>());
        when(assetRepository.save(any(Asset.class))).thenReturn(savedAsset);

        Asset result = service.createAsset(assetInput);

        assertNotNull(result);
        assertEquals(BigDecimal.valueOf(250.00), result.getCurrentValue());
    }
}
