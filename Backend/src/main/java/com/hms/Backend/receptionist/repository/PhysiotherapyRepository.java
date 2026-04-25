package com.hms.Backend.receptionist.repository;

import com.hms.Backend.receptionist.model.PhysiotherapyAppointment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface PhysiotherapyRepository extends JpaRepository<PhysiotherapyAppointment, Long> {
}
