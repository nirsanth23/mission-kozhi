package com.hms.Backend.config;

import com.hms.Backend.admin.model.AdminInvoice;
import com.hms.Backend.admin.model.AdminTransaction;
import com.hms.Backend.admin.model.AdminInsuranceClaim;
import com.hms.Backend.admin.repository.AdminInvoiceRepository;
import com.hms.Backend.admin.repository.AdminTransactionRepository;
import com.hms.Backend.admin.repository.AdminInsuranceClaimRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.util.UUID;
import java.math.BigDecimal;

@Component
@Profile("dev-seeder") // Only runs if the 'dev-seeder' profile is active, ensuring safety in production
public class AdminBillingSeeder implements CommandLineRunner {

    private final AdminInvoiceRepository invoiceRepository;
    private final AdminTransactionRepository transactionRepository;
    private final AdminInsuranceClaimRepository claimRepository;

    public AdminBillingSeeder(AdminInvoiceRepository invoiceRepository,
                              AdminTransactionRepository transactionRepository,
                              AdminInsuranceClaimRepository claimRepository) {
        this.invoiceRepository = invoiceRepository;
        this.transactionRepository = transactionRepository;
        this.claimRepository = claimRepository;
    }

    @Override
    public void run(String... args) throws Exception {
        if (invoiceRepository.count() == 0) {
            System.out.println("Seeding Admin Billing & Insurance data...");

            // Seed Invoice 1 (Paid)
            AdminInvoice i1 = new AdminInvoice();
            i1.setInvoiceNumber("INV-" + UUID.randomUUID().toString().substring(0,8).toUpperCase());
            i1.setPatientName("John Doe");
            i1.setPatientId("HMS-1001");
            i1.setTotalAmount(BigDecimal.valueOf(500.0));
            i1.setNetAmount(BigDecimal.valueOf(500.0));
            i1.setPatientPayableAmount(BigDecimal.valueOf(500.0));
            i1.setStatus("Paid");
            i1 = invoiceRepository.save(i1);

            AdminTransaction t1 = new AdminTransaction();
            t1.setTransactionId("TXN-" + UUID.randomUUID().toString().substring(0,8).toUpperCase());
            t1.setInvoice(i1);
            t1.setPaymentName("John Doe");
            t1.setServiceDescription("OPD Consultation");
            t1.setAmount(BigDecimal.valueOf(500.0));
            t1.setMethod("Cash");
            t1.setType("PAYMENT");
            t1.setStatus("Completed");
            transactionRepository.save(t1);

            // Seed Invoice 2 (Insurance Eligible, Claim Pending)
            AdminInvoice i2 = new AdminInvoice();
            i2.setInvoiceNumber("INV-" + UUID.randomUUID().toString().substring(0,8).toUpperCase());
            i2.setPatientName("Robert J. Wilson");
            i2.setPatientId("MED-98234-W");
            i2.setTotalAmount(BigDecimal.valueOf(12450.0));
            i2.setInsuranceProvider("BlueCross Shield");
            i2.setPolicyNumber("BC-004521B");
            i2.setInsuranceEligibleStatus("Eligible");
            i2.setInsuranceCoveredAmount(BigDecimal.valueOf(9960.0));
            i2.setPatientPayableAmount(BigDecimal.valueOf(2490.0));
            i2.setNetAmount(BigDecimal.valueOf(12450.0));
            i2.setStatus("Pending");
            i2 = invoiceRepository.save(i2);

            AdminInsuranceClaim c1 = new AdminInsuranceClaim();
            c1.setClaimNumber("CLM-400912");
            c1.setInvoice(i2);
            c1.setPatientName("Robert J. Wilson");
            c1.setPatientId("MED-98234-W");
            c1.setProviderName("BlueCross Shield");
            c1.setPolicyNumber("BC-004521B");
            c1.setClaimedAmount(BigDecimal.valueOf(12450.0));
            c1.setApprovedAmount(BigDecimal.valueOf(9960.0));
            c1.setPatientPayableAmount(BigDecimal.valueOf(2490.0));
            c1.setStatus(com.hms.Backend.admin.enums.ClaimStatus.SUBMITTED);
            claimRepository.save(c1);

            // Seed Invoice 3 (Rejected Claim)
            AdminInvoice i3 = new AdminInvoice();
            i3.setInvoiceNumber("INV-" + UUID.randomUUID().toString().substring(0,8).toUpperCase());
            i3.setPatientName("Sarah McAllister");
            i3.setPatientId("MED-11209-M");
            i3.setTotalAmount(BigDecimal.valueOf(2140.50));
            i3.setInsuranceProvider("Aetna Global");
            i3.setPolicyNumber("AE-X7723");
            i3.setInsuranceEligibleStatus("Eligible");
            i3.setInsuranceCoveredAmount(BigDecimal.valueOf(1712.40));
            i3.setPatientPayableAmount(BigDecimal.valueOf(428.10));
            i3.setNetAmount(BigDecimal.valueOf(2140.50));
            i3.setStatus("Pending");
            i3 = invoiceRepository.save(i3);

            AdminInsuranceClaim c2 = new AdminInsuranceClaim();
            c2.setClaimNumber("CLM-400913");
            c2.setInvoice(i3);
            c2.setPatientName("Sarah McAllister");
            c2.setPatientId("MED-11209-M");
            c2.setProviderName("Aetna Global");
            c2.setPolicyNumber("AE-X7723");
            c2.setClaimedAmount(BigDecimal.valueOf(2140.50));
            c2.setApprovedAmount(BigDecimal.ZERO);
            c2.setPatientPayableAmount(BigDecimal.valueOf(2140.50));
            c2.setStatus(com.hms.Backend.admin.enums.ClaimStatus.REJECTED);
            c2.setRejectionReason("Policy expired before service date.");
            claimRepository.save(c2);

            System.out.println("Admin Billing & Insurance seeder complete.");
        }
    }
}
