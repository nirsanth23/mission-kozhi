package com.hms.Backend.nurse.repository;

import com.hms.Backend.nurse.model.NurseFoodRequest;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface NurseFoodRequestRepository extends JpaRepository<NurseFoodRequest, Long> {
    List<NurseFoodRequest> findByWardOrUnitNameOrderByRequestDateDescRequestTimeDesc(String wardOrUnitName);
}
