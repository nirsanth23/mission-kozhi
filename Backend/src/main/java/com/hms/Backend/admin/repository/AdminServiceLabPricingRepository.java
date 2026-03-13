package com.hms.Backend.admin.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.hms.Backend.admin.model.AdminServiceLabPricing;

public interface AdminServiceLabPricingRepository extends JpaRepository<AdminServiceLabPricing, Long> {

    List<AdminServiceLabPricing> findAllByOrderBySectionTitleAscDisplayOrderAscIdAsc();

    List<AdminServiceLabPricing> findBySectionKeyIgnoreCaseOrderByDisplayOrderAscIdAsc(String sectionKey);

    void deleteBySectionKeyIgnoreCase(String sectionKey);

    boolean existsBySectionKeyIgnoreCase(String sectionKey);
}
