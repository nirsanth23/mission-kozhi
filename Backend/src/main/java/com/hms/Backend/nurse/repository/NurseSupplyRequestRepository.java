package com.hms.Backend.nurse.repository;

import com.hms.Backend.nurse.model.NurseSupplyRequest;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface NurseSupplyRequestRepository extends JpaRepository<NurseSupplyRequest, Long> {
    List<NurseSupplyRequest> findAllByOrderByRequestedAtDesc();
}
