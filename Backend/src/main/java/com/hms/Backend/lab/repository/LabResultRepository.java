package com.hms.Backend.lab.repository;

import com.hms.Backend.lab.model.LabResult;
import com.hms.Backend.doctor.model.DoctorLabRequestItem;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface LabResultRepository extends JpaRepository<LabResult, Long> {
    Optional<LabResult> findByRequestItem(DoctorLabRequestItem requestItem);
    Optional<LabResult> findByRequestItemId(Long requestItemId);
}
