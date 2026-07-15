package com.hms.Backend.doctor.repository;

import com.hms.Backend.doctor.model.DoctorLabRequestItem;
import com.hms.Backend.lab.model.enums.LabCategory;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface DoctorLabRequestItemRepository extends JpaRepository<DoctorLabRequestItem, Long> {
    
    @Query("SELECT i FROM DoctorLabRequestItem i JOIN DoctorLabTest t ON i.testCode = t.testCode WHERE t.labCategory = :category")
    List<DoctorLabRequestItem> findByLabCategory(@Param("category") LabCategory category);

    @Query("SELECT i FROM DoctorLabRequestItem i JOIN DoctorLabTest t ON i.testCode = t.testCode WHERE t.labCategory = :category AND i.status <> 'PENDING'")
    List<DoctorLabRequestItem> findByLabCategoryExcludingPending(@Param("category") LabCategory category);

    @Query("SELECT i FROM DoctorLabRequestItem i JOIN DoctorLabTest t ON i.testCode = t.testCode WHERE t.labCategory = :category AND i.status = :status")
    List<DoctorLabRequestItem> findByLabCategoryAndStatus(@Param("category") LabCategory category, @Param("status") String status);

    @Query("SELECT COUNT(i) FROM DoctorLabRequestItem i JOIN DoctorLabTest t ON i.testCode = t.testCode WHERE t.labCategory = :category AND i.status = 'SENT_TO_LAB' AND i.assignedTo IS NULL")
    long countPendingByLabCategory(@Param("category") LabCategory category);

    long countByAssignedToAndStatus(String assignedTo, String status);

    long countByStatus(String status);

    long countByStatusNotAndEmergency(String status, Boolean emergency);

    @Query("SELECT i FROM DoctorLabRequestItem i WHERE i.assignedTo = :username AND i.status <> 'COMPLETED'")
    List<DoctorLabRequestItem> findActiveTestsForTechnician(@Param("username") String username);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT i FROM DoctorLabRequestItem i WHERE i.id = :id")
    Optional<DoctorLabRequestItem> findByIdForUpdate(@Param("id") Long id);

    @Query("SELECT i.completedAt FROM DoctorLabRequestItem i JOIN DoctorLabTest t ON i.testCode = t.testCode " +
           "WHERE t.labCategory = :category AND i.status = 'COMPLETED' AND i.completedAt >= :startOfWeek")
    List<java.time.LocalDateTime> findCompletedAtByLabCategoryAndCompletedAtAfter(
            @Param("category") LabCategory category, 
            @Param("startOfWeek") java.time.LocalDateTime startOfWeek);

    @Query("SELECT i.completedAt FROM DoctorLabRequestItem i " +
           "WHERE i.status = 'COMPLETED' AND i.completedAt >= :startOfWeek")
    List<java.time.LocalDateTime> findCompletedAtByCompletedAtAfter(
            @Param("startOfWeek") java.time.LocalDateTime startOfWeek);

    @Query("SELECT i.completedAt FROM DoctorLabRequestItem i JOIN DoctorLabTest t ON i.testCode = t.testCode " +
           "WHERE t.labCategory = :category AND i.status = 'COMPLETED' AND i.completedAt >= :startOfLastWeek AND i.completedAt <= :endOfLastWeek")
    List<java.time.LocalDateTime> findCompletedAtByLabCategoryAndCompletedAtBetween(
            @Param("category") LabCategory category, 
            @Param("startOfLastWeek") java.time.LocalDateTime startOfLastWeek,
            @Param("endOfLastWeek") java.time.LocalDateTime endOfLastWeek);

    @Query("SELECT i.completedAt FROM DoctorLabRequestItem i " +
           "WHERE i.status = 'COMPLETED' AND i.completedAt >= :startOfLastWeek AND i.completedAt <= :endOfLastWeek")
    List<java.time.LocalDateTime> findCompletedAtByCompletedAtBetween(
            @Param("startOfLastWeek") java.time.LocalDateTime startOfLastWeek,
            @Param("endOfLastWeek") java.time.LocalDateTime endOfLastWeek);
}

