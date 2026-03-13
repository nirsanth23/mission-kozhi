package com.hms.Backend.admin.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.hms.Backend.admin.model.HospitalProfile;

public interface HospitalProfileRepository extends JpaRepository<HospitalProfile, Long> {
}
