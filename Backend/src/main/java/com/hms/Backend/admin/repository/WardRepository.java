package com.hms.Backend.admin.repository;

import com.hms.Backend.admin.model.Ward;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface WardRepository extends JpaRepository<Ward, Long> {
	java.util.Optional<Ward> findByNameIgnoreCase(String name);
	java.util.List<Ward> findByCategoryContainingIgnoreCase(String category);
	java.util.List<Ward> findByCategoryIgnoreCase(String category);
	java.util.List<Ward> findByDepartmentId(Long departmentId);
	long countByDepartmentId(Long departmentId);
	java.util.Optional<Ward> findByWardCode(String wardCode);
	java.util.List<Ward> findByClinicalAreaTypeIgnoreCase(String clinicalAreaType);
}
