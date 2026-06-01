package com.hms.Backend.admin.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.hms.Backend.admin.model.AdminServiceLabNursePricingSection;

/**
 * This repository handles database operations for pricing sections/categories.
 */
public interface AdminServiceLabNursePricingSectionRepository extends JpaRepository<AdminServiceLabNursePricingSection, Long> {

    List<AdminServiceLabNursePricingSection> findAllByOrderBySectionTitleAsc();

    Optional<AdminServiceLabNursePricingSection> findBySectionKeyIgnoreCase(String sectionKey);

    Optional<AdminServiceLabNursePricingSection> findBySectionTitleIgnoreCase(String sectionTitle);

    boolean existsBySectionKeyIgnoreCase(String sectionKey);

    void deleteBySectionKeyIgnoreCase(String sectionKey);
}
