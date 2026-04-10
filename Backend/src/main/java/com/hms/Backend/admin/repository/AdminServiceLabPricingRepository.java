package com.hms.Backend.admin.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.hms.Backend.admin.model.AdminServiceLabPricing;

public interface AdminServiceLabPricingRepository extends JpaRepository<AdminServiceLabPricing, Long> {

    List<AdminServiceLabPricing> findAllByOrderBySectionSectionTitleAscDisplayOrderAscIdAsc();

    List<AdminServiceLabPricing> findBySectionSectionKeyIgnoreCaseOrderByDisplayOrderAscIdAsc(String sectionKey);

    void deleteBySectionSectionKeyIgnoreCase(String sectionKey);

    boolean existsBySectionSectionKeyIgnoreCase(String sectionKey);
}
