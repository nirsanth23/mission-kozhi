package com.hms.Backend.lab.repository;

import com.hms.Backend.lab.model.LabTestReagentConfig;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface LabTestReagentConfigRepository extends JpaRepository<LabTestReagentConfig, Long> {
    List<LabTestReagentConfig> findByTestCodeAndIsActiveTrue(String testCode);
    List<LabTestReagentConfig> findByLabCategoryAndIsActiveTrue(String lab);
    boolean existsByTestCodeAndItemId(String code, Long itemId);
}
