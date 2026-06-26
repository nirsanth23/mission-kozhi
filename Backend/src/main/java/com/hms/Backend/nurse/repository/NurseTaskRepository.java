package com.hms.Backend.nurse.repository;

import com.hms.Backend.nurse.model.NurseTask;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface NurseTaskRepository extends JpaRepository<NurseTask, Long> {
    List<NurseTask> findByNurseIdOrderByCreatedAtAsc(String nurseId);
}
