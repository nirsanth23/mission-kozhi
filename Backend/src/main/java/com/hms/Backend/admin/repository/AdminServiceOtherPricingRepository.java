package com.hms.Backend.admin.repository;

import java.util.List;

import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import com.hms.Backend.admin.model.AdminServiceOtherPricing;
import com.hms.Backend.admin.model.AdminServiceLabNursePricingSection;

public interface AdminServiceOtherPricingRepository extends JpaRepository<AdminServiceOtherPricing, Long> {

    List<AdminServiceOtherPricing> findAllByOrderBySectionSectionTitleAscDisplayOrderAscIdAsc();

    List<AdminServiceOtherPricing> findBySectionSectionKeyIgnoreCaseOrderByDisplayOrderAscIdAsc(String sectionKey);

    Optional<AdminServiceOtherPricing> findByItemNameAndSection(String itemName, AdminServiceLabNursePricingSection section);
    
    List<AdminServiceOtherPricing> findByItemNameIgnoreCase(String itemName);

    void deleteBySectionSectionKeyIgnoreCase(String sectionKey);

    boolean existsBySectionSectionKeyIgnoreCase(String sectionKey);
}
