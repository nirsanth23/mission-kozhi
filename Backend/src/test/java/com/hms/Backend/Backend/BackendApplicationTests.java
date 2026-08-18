package com.hms.Backend.Backend;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import com.hms.Backend.admin.model.BloodDonor;
import com.hms.Backend.admin.model.BloodUnit;
import com.hms.Backend.admin.repository.BloodDonorRepository;
import com.hms.Backend.admin.repository.BloodUnitRepository;
import com.hms.Backend.admin.repository.DisposalRecordRepository;
import com.hms.Backend.admin.service.BloodUnitService;

import java.time.LocalDate;
import java.util.Optional;

@ExtendWith(MockitoExtension.class)
class BackendApplicationTests {

    @InjectMocks
    private BloodUnitService bloodUnitService;

    @Mock
    private BloodDonorRepository bloodDonorRepository;

    @Mock
    private BloodUnitRepository bloodUnitRepository;

    @Mock
    private DisposalRecordRepository disposalRecordRepository;

    @Test
    void testCreateBloodUnitIncrementsDonorCount() {
        // Setup mock donor
        BloodDonor donor = new BloodDonor();
        donor.setDonorId("DNR-111");
        donor.setTotalDonations(5);
        donor.setLastDonated("Never");

        when(bloodDonorRepository.findByDonorId("DNR-111")).thenReturn(Optional.of(donor));

        // Setup payload
        BloodUnit payload = new BloodUnit();
        payload.setDonorId("DNR-111");
        payload.setCollectionDate(LocalDate.of(2026, 6, 16));

        // Stub save methods to return the passed entity
        when(bloodUnitRepository.save(any(BloodUnit.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(bloodDonorRepository.save(any(BloodDonor.class))).thenAnswer(invocation -> invocation.getArgument(0));

        // Execute
        BloodUnit result = bloodUnitService.createBloodUnit(payload);

        // Verify donor incremented
        assertEquals(6, donor.getTotalDonations());
        assertEquals("Jun 16, 2026", donor.getLastDonated());
        verify(bloodDonorRepository, times(1)).save(donor);
        verify(bloodUnitRepository, times(1)).save(any(BloodUnit.class));
    }

    @Test
    void testUpdateBloodUnitChangesDonors() {
        // Existing unit has donor DNR-111
        BloodUnit existingUnit = new BloodUnit();
        existingUnit.setId(1L);
        existingUnit.setDonorId("DNR-111");
        existingUnit.setCollectionDate(LocalDate.of(2026, 6, 16));

        when(bloodUnitRepository.findById(1L)).thenReturn(Optional.of(existingUnit));

        // Old donor DNR-111
        BloodDonor oldDonor = new BloodDonor();
        oldDonor.setDonorId("DNR-111");
        oldDonor.setTotalDonations(5);

        // New donor DNR-222
        BloodDonor newDonor = new BloodDonor();
        newDonor.setDonorId("DNR-222");
        newDonor.setTotalDonations(2);
        newDonor.setLastDonated("Never");

        when(bloodDonorRepository.findByDonorId("DNR-111")).thenReturn(Optional.of(oldDonor));
        when(bloodDonorRepository.findByDonorId("DNR-222")).thenReturn(Optional.of(newDonor));

        // Payload has new donor DNR-222 and new collection date
        BloodUnit payload = new BloodUnit();
        payload.setDonorId("DNR-222");
        payload.setCollectionDate(LocalDate.of(2026, 6, 17));

        when(bloodUnitRepository.save(any(BloodUnit.class))).thenAnswer(invocation -> invocation.getArgument(0));

        // Execute
        bloodUnitService.updateBloodUnit(1L, payload);

        // Verify old donor decremented
        assertEquals(4, oldDonor.getTotalDonations());
        verify(bloodDonorRepository, times(1)).save(oldDonor);

        // Verify new donor incremented and lastDonated updated
        assertEquals(3, newDonor.getTotalDonations());
        assertEquals("Jun 17, 2026", newDonor.getLastDonated());
        verify(bloodDonorRepository, times(1)).save(newDonor);
    }

    @Test
    void testDeleteBloodUnitDecrementsDonor() {
        // Existing unit has donor DNR-111
        BloodUnit existingUnit = new BloodUnit();
        existingUnit.setId(1L);
        existingUnit.setDonorId("DNR-111");

        when(bloodUnitRepository.findById(1L)).thenReturn(Optional.of(existingUnit));

        // Donor DNR-111
        BloodDonor donor = new BloodDonor();
        donor.setDonorId("DNR-111");
        donor.setTotalDonations(5);

        when(bloodDonorRepository.findByDonorId("DNR-111")).thenReturn(Optional.of(donor));

        // Execute
        bloodUnitService.deleteBloodUnit(1L);

        // Verify donor decremented and unit soft-deleted
        assertEquals(4, donor.getTotalDonations());
        verify(bloodDonorRepository, times(1)).save(donor);
        assertTrue(existingUnit.getDeleted());
        assertEquals("Discarded", existingUnit.getStatus());
        verify(bloodUnitRepository, times(1)).save(existingUnit);
        verify(disposalRecordRepository, times(1)).save(any());
    }
}





