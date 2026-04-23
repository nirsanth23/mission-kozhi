package com.hms.Backend.admin.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.hms.Backend.admin.model.AdminServiceNursePricing;

public interface AdminServiceNursePricingRepository extends JpaRepository<AdminServiceNursePricing, Long> {

    List<AdminServiceNursePricing> findAllByOrderBySectionSectionTitleAscDisplayOrderAscIdAsc();

    List<AdminServiceNursePricing> findBySectionSectionKeyIgnoreCaseOrderByDisplayOrderAscIdAsc(String sectionKey);

    void deleteBySectionSectionKeyIgnoreCase(String sectionKey);

    boolean existsBySectionSectionKeyIgnoreCase(String sectionKey);
}
