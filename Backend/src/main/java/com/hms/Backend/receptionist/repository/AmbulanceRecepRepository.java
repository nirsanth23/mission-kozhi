package com.hms.Backend.receptionist.repository;

import com.hms.Backend.receptionist.model.AmbulanceRecep;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

@Repository
public interface AmbulanceRecepRepository extends JpaRepository<AmbulanceRecep, Long> {
    
    // We can fetch the maximum ID directly since it's an auto-increment primary key
    // The next booking id will just be "AMB" + (maxId + 1)
    @Query("SELECT COALESCE(MAX(a.id), 0) FROM AmbulanceRecep a")
    Long findMaxId();
}
