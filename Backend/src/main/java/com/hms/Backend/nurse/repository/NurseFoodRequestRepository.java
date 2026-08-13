package com.hms.Backend.nurse.repository;

import com.hms.Backend.nurse.model.NurseFoodRequest;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

@Repository
public interface NurseFoodRequestRepository extends JpaRepository<NurseFoodRequest, Long> {
    @Query("""
        SELECT r FROM NurseFoodRequest r
        WHERE r.wardOrUnitName = :wardOrUnitName
        ORDER BY r.requestDate DESC, r.requestTime DESC
    """)
    List<NurseFoodRequest> findByWardOrUnitNameOrderByRequestDateDescRequestTimeDesc(
        @Param("wardOrUnitName") String wardOrUnitName
    );
}
