package com.hms.Backend.lab.repository;

import com.hms.Backend.doctor.model.DoctorLabRequestItem;
import com.hms.Backend.lab.model.Sample;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface SampleRepository extends JpaRepository<Sample, Long> {
    Optional<Sample> findByBarcodeNumber(String barcodeNumber);
    Optional<Sample> findByRequestItem(DoctorLabRequestItem requestItem);
}
