package com.hms.Backend.admin.repository;

import com.hms.Backend.admin.model.DietaryOrder;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface DietaryOrderRepository extends JpaRepository<DietaryOrder, Long> {
    List<DietaryOrder> findByOrderDateOrderByWardNameAsc(LocalDate orderDate);
    Optional<DietaryOrder> findByOrderDateAndWardName(LocalDate orderDate, String wardName);
}
