package com.hms.Backend.admin.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.hms.Backend.admin.model.AdminServiceLabPricingSection;

public interface AdminServiceLabPricingSectionRepository extends JpaRepository<AdminServiceLabPricingSection, Long> {

    List<AdminServiceLabPricingSection> findAllByOrderBySectionTitleAsc();

    Optional<AdminServiceLabPricingSection> findBySectionKeyIgnoreCase(String sectionKey);

    boolean existsBySectionKeyIgnoreCase(String sectionKey);

    void deleteBySectionKeyIgnoreCase(String sectionKey);
}
