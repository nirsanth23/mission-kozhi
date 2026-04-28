package com.hms.Backend.admin.repository;

import java.util.List;

import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import com.hms.Backend.admin.model.AdminServiceNursePricing;
import com.hms.Backend.admin.model.AdminServiceLabNursePricingSection;

public interface AdminServiceNursePricingRepository extends JpaRepository<AdminServiceNursePricing, Long> {

    List<AdminServiceNursePricing> findAllByOrderBySectionSectionTitleAscDisplayOrderAscIdAsc();

    List<AdminServiceNursePricing> findBySectionSectionKeyIgnoreCaseOrderByDisplayOrderAscIdAsc(String sectionKey);

    Optional<AdminServiceNursePricing> findByItemNameAndSection(String itemName, AdminServiceLabNursePricingSection section);

    void deleteBySectionSectionKeyIgnoreCase(String sectionKey);

    boolean existsBySectionSectionKeyIgnoreCase(String sectionKey);
}
