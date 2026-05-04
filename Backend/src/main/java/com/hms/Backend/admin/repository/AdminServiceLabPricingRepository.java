package com.hms.Backend.admin.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.hms.Backend.admin.model.AdminServiceLabPricing;

/**
 * This repository handles database operations (Save, Find, Delete) for lab pricing items.
 */
public interface AdminServiceLabPricingRepository extends JpaRepository<AdminServiceLabPricing, Long> {

    List<AdminServiceLabPricing> findAllByOrderBySectionSectionTitleAscDisplayOrderAscIdAsc();

    List<AdminServiceLabPricing> findBySectionSectionKeyIgnoreCaseOrderByDisplayOrderAscIdAsc(String sectionKey);

    Optional<AdminServiceLabPricing> findByTestCodeIgnoreCase(String testCode);

    void deleteBySectionSectionKeyIgnoreCase(String sectionKey);

    boolean existsBySectionSectionKeyIgnoreCase(String sectionKey);
}
