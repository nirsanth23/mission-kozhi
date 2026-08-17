package com.hms.Backend.admin.repository;

import com.hms.Backend.admin.model.AmbulanceBooking;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AmbulanceBookingRepository extends JpaRepository<AmbulanceBooking, Long> {
    List<AmbulanceBooking> findByStatus(String status);

    @Query("SELECT COALESCE(MAX(b.id), 0) FROM AmbulanceBooking b")
    Long findMaxId();
}
