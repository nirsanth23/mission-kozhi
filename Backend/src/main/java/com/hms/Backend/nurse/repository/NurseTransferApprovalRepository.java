package com.hms.Backend.nurse.repository;

import com.hms.Backend.nurse.model.NurseTransferApproval;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface NurseTransferApprovalRepository extends JpaRepository<NurseTransferApproval, Integer> {
    
    List<NurseTransferApproval> findByPatientIdOrderByRequestedAtDesc(String patientId);
    
    List<NurseTransferApproval> findByApprovalStatusOrderByRequestedAtDesc(String approvalStatus);
    
    List<NurseTransferApproval> findByApprovalDoctorIdOrderByRequestedAtDesc(Integer doctorId);
    
    List<NurseTransferApproval> findByRequestedByNurseIdOrderByRequestedAtDesc(Integer nurseId);
    
    @Query("SELECT ta FROM NurseTransferApproval ta WHERE ta.transferId = :transferId")
    NurseTransferApproval findByTransferId(@Param("transferId") Integer transferId);
    
    @Query("SELECT ta FROM NurseTransferApproval ta WHERE ta.approvalStatus = 'Pending' ORDER BY ta.requestedAt DESC")
    List<NurseTransferApproval> findPendingApprovals();
}
