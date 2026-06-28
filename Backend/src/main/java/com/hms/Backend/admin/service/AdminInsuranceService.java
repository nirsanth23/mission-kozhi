package com.hms.Backend.admin.service;

import com.hms.Backend.admin.dto.*;
import com.hms.Backend.admin.enums.ClaimStatus;
import com.hms.Backend.admin.enums.EligibilityStatus;
import com.hms.Backend.admin.model.AdminInsuranceClaim;
import com.hms.Backend.admin.model.AdminInvoice;
import com.hms.Backend.admin.model.AdminNotification;
import com.hms.Backend.admin.repository.AdminInsuranceClaimRepository;
import com.hms.Backend.admin.repository.AdminInvoiceRepository;
import com.hms.Backend.admin.repository.AdminNotificationRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.UUID;

@Service
public class AdminInsuranceService {

    private final AdminInsuranceClaimRepository claimRepository;
    private final AdminInvoiceRepository invoiceRepository;
    private final AdminNotificationRepository notificationRepository;

    public AdminInsuranceService(AdminInsuranceClaimRepository claimRepository,
                                 AdminInvoiceRepository invoiceRepository,
                                 AdminNotificationRepository notificationRepository) {
        this.claimRepository = claimRepository;
        this.invoiceRepository = invoiceRepository;
        this.notificationRepository = notificationRepository;
    }

    public Page<AdminInsuranceClaimDto> getClaims(String search, ClaimStatus status, String provider, 
                                                  LocalDateTime fromDate, LocalDateTime toDate, Pageable pageable) {
        return claimRepository.searchClaims(search, status, provider, fromDate, toDate, pageable)
                .map(this::mapToDto);
    }

    public InsuranceClaimDashboardDto getDashboardStats() {
        InsuranceClaimDashboardDto dto = new InsuranceClaimDashboardDto();
        
        long totalClaims = claimRepository.count();
        long pending = claimRepository.countByStatus(ClaimStatus.SUBMITTED);
        long underReview = claimRepository.countByStatus(ClaimStatus.UNDER_REVIEW);
        long approved = claimRepository.countByStatus(ClaimStatus.APPROVED) + claimRepository.countByStatus(ClaimStatus.PARTIALLY_APPROVED);
        long rejected = claimRepository.countByStatus(ClaimStatus.REJECTED);
        long settled = claimRepository.countByStatus(ClaimStatus.SETTLED);
        
        dto.setTotalClaims(totalClaims);
        dto.setPendingClaims(pending);
        dto.setUnderReviewClaims(underReview);
        dto.setApprovedClaims(approved);
        dto.setRejectedClaims(rejected);
        dto.setSettledClaims(settled);
        
        dto.setTotalClaimedAmount(claimRepository.sumTotalClaimedAmount());
        dto.setTotalApprovedAmount(claimRepository.sumTotalApprovedAmount());
        dto.setTotalRejectedAmount(claimRepository.sumTotalRejectedAmount());
        
        long closedClaims = approved + rejected + settled;
        dto.setApprovalRate(closedClaims > 0 ? ((double) approved / closedClaims) * 100 : 0.0);
        
        return dto;
    }

    @Transactional
    public AdminInsuranceClaimDto createClaim(CreateInsuranceClaimRequestDto req) {
        AdminInsuranceClaim claim = new AdminInsuranceClaim();
        
        // Generate unique claim number
        String claimNumber;
        do {
            claimNumber = "CLM-" + LocalDate.now().getYear() + "-" + UUID.randomUUID().toString().substring(0, 6).toUpperCase();
        } while (claimRepository.existsByClaimNumber(claimNumber));
        
        claim.setClaimNumber(claimNumber);
        
        if (req.getInvoiceId() != null) {
            AdminInvoice invoice = invoiceRepository.findById(req.getInvoiceId())
                    .orElseThrow(() -> new IllegalArgumentException("Invoice not found"));
            claim.setInvoice(invoice);
        }
        
        claim.setPatientId(req.getPatientId());
        claim.setPatientName(req.getPatientName());
        claim.setProviderName(req.getProviderName());
        claim.setPolicyNumber(req.getPolicyNumber());
        claim.setCoverageDetails(req.getCoverageDetails());
        claim.setPolicyValidFrom(req.getPolicyValidFrom());
        claim.setPolicyValidTo(req.getPolicyValidTo());
        claim.setCoverageLimit(req.getCoverageLimit());
        claim.setClaimedAmount(req.getClaimedAmount());
        
        claim.setStatus(req.isSubmitImmediately() ? ClaimStatus.SUBMITTED : ClaimStatus.DRAFT);
        if (req.isSubmitImmediately()) {
            claim.setSubmittedAt(LocalDateTime.now());
            createNotification("Claim Submitted", "Claim " + claim.getClaimNumber() + " has been submitted for review.");
        }
        
        // Local eligibility check logic
        claim.setEligibilityStatus(determineEligibility(claim));
        
        claim = claimRepository.save(claim);
        return mapToDto(claim);
    }

    public InsuranceEligibilityResponseDto validateEligibility(InsuranceEligibilityRequestDto req) {
        InsuranceEligibilityResponseDto res = new InsuranceEligibilityResponseDto();
        
        if (req.getPolicyValidTo() != null && req.getPolicyValidTo().isBefore(LocalDate.now())) {
            res.setStatus(EligibilityStatus.EXPIRED);
            res.setMessage("Policy has expired.");
        } else if (req.getPolicyValidFrom() != null && req.getPolicyValidFrom().isAfter(LocalDate.now())) {
            res.setStatus(EligibilityStatus.NOT_ELIGIBLE);
            res.setMessage("Policy is not yet active.");
        } else {
            res.setStatus(EligibilityStatus.ELIGIBLE);
            res.setMessage("Policy is currently active and eligible.");
        }
        
        res.setCoverageLimit(req.getCoverageLimit());
        res.setRemainingCoverage(req.getCoverageLimit()); // Local validation, full remaining for now
        return res;
    }

    private EligibilityStatus determineEligibility(AdminInsuranceClaim claim) {
        if (claim.getPolicyValidTo() != null && claim.getPolicyValidTo().isBefore(LocalDate.now())) {
            return EligibilityStatus.EXPIRED;
        }
        return EligibilityStatus.NEEDS_REVIEW; // Default for created claim needing manual review
    }

    public AdminInsuranceClaimDto getClaim(Long id) {
        return mapToDto(claimRepository.findById(id).orElseThrow(() -> new IllegalArgumentException("Claim not found")));
    }

    @Transactional
    public AdminInsuranceClaimDto submitClaim(Long id) {
        AdminInsuranceClaim claim = claimRepository.findById(id).orElseThrow(() -> new IllegalArgumentException("Claim not found"));
        if (claim.getStatus() != ClaimStatus.DRAFT) {
            throw new IllegalStateException("Only DRAFT claims can be submitted");
        }
        claim.setStatus(ClaimStatus.SUBMITTED);
        claim.setSubmittedAt(LocalDateTime.now());
        createNotification("Claim Submitted", "Claim " + claim.getClaimNumber() + " has been submitted.");
        return mapToDto(claimRepository.save(claim));
    }

    @Transactional
    public AdminInsuranceClaimDto reviewClaim(Long id, ClaimReviewRequestDto req) {
        AdminInsuranceClaim claim = claimRepository.findById(id).orElseThrow(() -> new IllegalArgumentException("Claim not found"));
        if (claim.getStatus() == ClaimStatus.SETTLED || claim.getStatus() == ClaimStatus.CANCELLED) {
            throw new IllegalStateException("Cannot review settled or cancelled claims.");
        }
        claim.setStatus(ClaimStatus.UNDER_REVIEW);
        claim.setReviewNotes(req.getReviewNotes());
        claim.setReviewedAt(LocalDateTime.now());
        return mapToDto(claimRepository.save(claim));
    }

    @Transactional
    public AdminInsuranceClaimDto approveClaim(Long id, ClaimReviewRequestDto req) {
        AdminInsuranceClaim claim = claimRepository.findById(id).orElseThrow(() -> new IllegalArgumentException("Claim not found"));
        if (claim.getStatus() == ClaimStatus.REJECTED || claim.getStatus() == ClaimStatus.CANCELLED || claim.getStatus() == ClaimStatus.SETTLED) {
            throw new IllegalStateException("Cannot approve this claim due to current status: " + claim.getStatus());
        }
        
        if (req.getApprovedAmount() == null || req.getApprovedAmount().compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("Approved amount must be greater than zero.");
        }
        
        if (req.getApprovedAmount().compareTo(claim.getClaimedAmount()) > 0) {
            throw new IllegalArgumentException("Approved amount cannot exceed claimed amount.");
        }
        
        claim.setApprovedAmount(req.getApprovedAmount());
        claim.setRejectedAmount(claim.getClaimedAmount().subtract(req.getApprovedAmount()));
        
        if (req.getApprovedAmount().compareTo(claim.getClaimedAmount()) == 0) {
            claim.setStatus(ClaimStatus.APPROVED);
        } else {
            claim.setStatus(ClaimStatus.PARTIALLY_APPROVED);
        }
        
        if (req.getReviewNotes() != null) {
            claim.setReviewNotes(req.getReviewNotes());
        }
        
        claim.setApprovedAt(LocalDateTime.now());
        createNotification("Claim Approved", "Claim " + claim.getClaimNumber() + " was approved.");
        
        return mapToDto(claimRepository.save(claim));
    }

    @Transactional
    public AdminInsuranceClaimDto rejectClaim(Long id, ClaimReviewRequestDto req) {
        AdminInsuranceClaim claim = claimRepository.findById(id).orElseThrow(() -> new IllegalArgumentException("Claim not found"));
        if (claim.getStatus() == ClaimStatus.APPROVED || claim.getStatus() == ClaimStatus.SETTLED || claim.getStatus() == ClaimStatus.CANCELLED) {
            throw new IllegalStateException("Cannot reject this claim due to current status: " + claim.getStatus());
        }
        
        if (req.getRejectionReason() == null || req.getRejectionReason().isBlank()) {
            throw new IllegalArgumentException("Rejection reason is required.");
        }
        
        claim.setRejectionReason(req.getRejectionReason());
        claim.setRejectedAmount(claim.getClaimedAmount());
        claim.setStatus(ClaimStatus.REJECTED);
        claim.setRejectedAt(LocalDateTime.now());
        
        if (req.getReviewNotes() != null) {
            claim.setReviewNotes(req.getReviewNotes());
        }
        
        createNotification("Claim Rejected", "Claim " + claim.getClaimNumber() + " was rejected.");
        
        return mapToDto(claimRepository.save(claim));
    }

    @Transactional
    public AdminInsuranceClaimDto settleClaim(Long id) {
        AdminInsuranceClaim claim = claimRepository.findById(id).orElseThrow(() -> new IllegalArgumentException("Claim not found"));
        if (claim.getStatus() != ClaimStatus.APPROVED && claim.getStatus() != ClaimStatus.PARTIALLY_APPROVED) {
            throw new IllegalStateException("Only approved claims can be settled.");
        }
        
        claim.setStatus(ClaimStatus.SETTLED);
        claim.setSettledAt(LocalDateTime.now());
        
        createNotification("Claim Settled", "Claim " + claim.getClaimNumber() + " has been settled.");
        
        return mapToDto(claimRepository.save(claim));
    }

    @Transactional
    public AdminInsuranceClaimDto cancelClaim(Long id) {
        AdminInsuranceClaim claim = claimRepository.findById(id).orElseThrow(() -> new IllegalArgumentException("Claim not found"));
        if (claim.getStatus() == ClaimStatus.APPROVED || claim.getStatus() == ClaimStatus.SETTLED) {
            throw new IllegalStateException("Cannot cancel approved or settled claims.");
        }
        
        claim.setStatus(ClaimStatus.CANCELLED);
        return mapToDto(claimRepository.save(claim));
    }

    private void createNotification(String title, String message) {
        AdminNotification notif = new AdminNotification();
        notif.setTitle(title);
        notif.setMessage(message);
        notif.setType("INSURANCE");
        notif.setRead(false);
        notificationRepository.save(notif);
    }

    private AdminInsuranceClaimDto mapToDto(AdminInsuranceClaim claim) {
        AdminInsuranceClaimDto dto = new AdminInsuranceClaimDto();
        dto.setId(claim.getId());
        dto.setClaimNumber(claim.getClaimNumber());
        if (claim.getInvoice() != null) {
            dto.setInvoiceId(claim.getInvoice().getId());
            dto.setService(claim.getInvoice().getItems().isEmpty() ? "General" : claim.getInvoice().getItems().get(0).getItemName());
        }
        dto.setPatientName(claim.getPatientName());
        dto.setPatientId(claim.getPatientId());
        dto.setProviderName(claim.getProviderName());
        dto.setPolicyNumber(claim.getPolicyNumber());
        dto.setCoverageDetails(claim.getCoverageDetails());
        dto.setPolicyValidFrom(claim.getPolicyValidFrom());
        dto.setPolicyValidTo(claim.getPolicyValidTo());
        dto.setCoverageLimit(claim.getCoverageLimit());
        
        dto.setClaimedAmount(claim.getClaimedAmount());
        dto.setApprovedAmount(claim.getApprovedAmount());
        dto.setRejectedAmount(claim.getRejectedAmount());
        dto.setPatientPayableAmount(claim.getPatientPayableAmount());
        
        dto.setStatus(claim.getStatus());
        dto.setEligibilityStatus(claim.getEligibilityStatus());
        dto.setRejectionReason(claim.getRejectionReason());
        dto.setReviewNotes(claim.getReviewNotes());
        dto.setReviewedBy(claim.getReviewedBy());
        
        dto.setSubmittedAt(claim.getSubmittedAt());
        dto.setReviewedAt(claim.getReviewedAt());
        dto.setApprovedAt(claim.getApprovedAt());
        dto.setRejectedAt(claim.getRejectedAt());
        dto.setSettledAt(claim.getSettledAt());
        dto.setCreatedAt(claim.getCreatedAt());
        dto.setUpdatedAt(claim.getUpdatedAt());
        
        // Aliases
        dto.setClaimStatus(claim.getStatus());
        dto.setInsuranceEligibleStatus(claim.getEligibilityStatus());
        dto.setTotalAmount(claim.getClaimedAmount());
        dto.setInsurancePayable(claim.getApprovedAmount());
        dto.setPatientPayable(claim.getPatientPayableAmount());

        return dto;
    }
}
