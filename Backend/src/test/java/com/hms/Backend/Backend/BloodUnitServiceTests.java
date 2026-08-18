package com.hms.Backend.Backend;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import com.hms.Backend.admin.model.BloodUnit;
import com.hms.Backend.admin.model.BloodDonor;
import com.hms.Backend.admin.repository.BloodUnitRepository;
import com.hms.Backend.admin.repository.BloodDonorRepository;
import com.hms.Backend.admin.repository.DisposalRecordRepository;
import com.hms.Backend.admin.service.BloodUnitService;

import java.time.LocalDate;
import java.util.Optional;

@ExtendWith(MockitoExtension.class)
class BloodUnitServiceTests {

    @InjectMocks
    private BloodUnitService service;

    @Mock
    private BloodUnitRepository bloodUnitRepository;

    @Mock
    private BloodDonorRepository bloodDonorRepository;

    @Mock
    private DisposalRecordRepository disposalRecordRepository;

    @Test
    void testCreateBloodUnitIncrementsDonorDonationCount() {
        BloodUnit unit = new BloodUnit();
        unit.setDonorId("D-100");
        unit.setDonorName("John Doe");
        unit.setQuantity(2);
        unit.setCollectionDate(LocalDate.now());

        BloodDonor donor = new BloodDonor();
        donor.setDonorId("D-100");
        donor.setTotalDonations(5);

        when(bloodDonorRepository.findByDonorId("D-100")).thenReturn(Optional.of(donor));
        when(bloodUnitRepository.save(any(BloodUnit.class))).thenReturn(unit);

        BloodUnit result = service.createBloodUnit(unit);

        assertNotNull(result);
        assertEquals(7, donor.getTotalDonations()); // 5 + 2 = 7
        verify(bloodDonorRepository, times(1)).save(donor);
    }

    @Test
    void testCreateBloodUnitUpdatesDonorLastDonatedDate() {
        BloodUnit unit = new BloodUnit();
        unit.setDonorId("D-100");
        unit.setDonorName("John Doe");
        unit.setQuantity(1);
        unit.setCollectionDate(LocalDate.of(2026, 8, 15));

        BloodDonor donor = new BloodDonor();
        donor.setDonorId("D-100");
        donor.setTotalDonations(1);
        donor.setLastDonated("Jan 01, 2026");

        when(bloodDonorRepository.findByDonorId("D-100")).thenReturn(Optional.of(donor));
        when(bloodUnitRepository.save(any(BloodUnit.class))).thenReturn(unit);

        BloodUnit result = service.createBloodUnit(unit);

        assertNotNull(result);
        assertEquals("Aug 15, 2026", donor.getLastDonated());
        verify(bloodDonorRepository, times(1)).save(donor);
    }
}
