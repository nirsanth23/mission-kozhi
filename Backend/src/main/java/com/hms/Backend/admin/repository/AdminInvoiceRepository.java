package com.hms.Backend.admin.repository;

import com.hms.Backend.admin.model.AdminInvoice;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface AdminInvoiceRepository extends JpaRepository<AdminInvoice, Long>, JpaSpecificationExecutor<AdminInvoice> {
    
    List<AdminInvoice> findByStatus(String status);
    
    @Query("SELECT i FROM AdminInvoice i WHERE i.dueDate < CURRENT_DATE AND i.balanceDue > 0 AND i.status NOT IN ('Paid', 'Cancelled', 'Refunded', 'Overdue')")
    List<AdminInvoice> findNewlyOverdueInvoices();
    
    @Query("SELECT COUNT(i) FROM AdminInvoice i WHERE i.status IN ('Pending', 'Partially Paid', 'Overdue') OR (i.status = 'Locked' AND i.balanceDue > 0)")
    long countOutstandingInvoices();
    
    @Query("SELECT COUNT(i) FROM AdminInvoice i WHERE i.insuranceProvider IS NOT NULL AND i.insuranceProvider != ''")
    long countInsuranceClaims();
}
