package com.hms.Backend.nurse.repository;

import com.hms.Backend.nurse.model.OTBooking;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface OTBookingRepository extends JpaRepository<OTBooking, Long> {
    List<OTBooking> findByOperationDate(String operationDate);
}
