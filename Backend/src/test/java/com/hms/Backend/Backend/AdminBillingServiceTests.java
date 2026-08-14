package com.hms.Backend.Backend;

import com.hms.Backend.admin.dto.*;
import com.hms.Backend.admin.model.AdminInvoice;
import com.hms.Backend.admin.model.AdminNotification;
import com.hms.Backend.admin.model.AdminTransaction;
import com.hms.Backend.admin.repository.AdminInvoiceRepository;
import com.hms.Backend.admin.repository.AdminNotificationRepository;
import com.hms.Backend.admin.repository.AdminTransactionRepository;
import com.hms.Backend.admin.service.AdminBillingService;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.*;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.util.Collections;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@org.mockito.junit.jupiter.MockitoSettings(strictness = org.mockito.quality.Strictness.LENIENT)
class AdminBillingServiceTests {

    @InjectMocks
    private AdminBillingService service;

    @Mock private AdminInvoiceRepository invoiceRepository;
    @Mock private AdminTransactionRepository transactionRepository;
    @Mock private AdminNotificationRepository notificationRepository;

    // ─── Helpers ────────────────────────────────────────────────────────────

    private AdminInvoice basicInvoice(String status) {
        AdminInvoice inv = new AdminInvoice();
        inv.setId(1L);
        inv.setInvoiceNumber("INV-TEST01");
        inv.setPatientName("John Doe");
        inv.setPatientId("PAT-001");
        inv.setTotalAmount(new BigDecimal("1000.00"));
        inv.setNetAmount(new BigDecimal("1000.00"));
        inv.setAmountPaid(BigDecimal.ZERO);
        inv.setAmountRefunded(BigDecimal.ZERO);
        inv.setBalanceDue(new BigDecimal("1000.00"));
        inv.setStatus(status);
        return inv;
    }

    private TransactionRequestDto paymentReq(double amount) {
        TransactionRequestDto req = new TransactionRequestDto();
        req.setAmount(new BigDecimal(String.valueOf(amount)));
        req.setMethod("Cash");
        req.setPaymentName("John Doe");
        req.setServiceDescription("Consultation");
        return req;
    }

    // ─── createInvoice ───────────────────────────────────────────────────────

    @Test
    void testCreateInvoice_SetsStatusPendingAndGeneratesInvoiceNumber() {
        CreateInvoiceRequestDto req = new CreateInvoiceRequestDto();
        req.setPatientName("Alice");
        req.setPatientId("PAT-100");

        AdminInvoiceItemDto item = new AdminInvoiceItemDto();
        item.setItemName("X-Ray");
        item.setServiceType("Radiology");
        item.setQuantity(1);
        item.setUnitPrice(new BigDecimal("250.00"));
        req.setItems(List.of(item));

        when(invoiceRepository.save(any(AdminInvoice.class))).thenAnswer(inv -> {
            AdminInvoice saved = inv.getArgument(0);
            saved.setId(10L);
            return saved;
        });

        AdminInvoiceDto result = service.createInvoice(req);

        assertNotNull(result);
        assertEquals("Pending", result.getStatus());
        assertTrue(result.getInvoiceNumber().startsWith("INV-"));
        assertEquals(250.0, result.getSubtotalAmount());
        verify(invoiceRepository, times(1)).save(any(AdminInvoice.class));
    }

    @Test
    void testCreateInvoice_MultipleItems_SubtotalSumsCorrectly() {
        CreateInvoiceRequestDto req = new CreateInvoiceRequestDto();
        req.setPatientName("Bob");
        req.setPatientId("PAT-200");

        AdminInvoiceItemDto i1 = new AdminInvoiceItemDto();
        i1.setItemName("Blood Test");
        i1.setQuantity(2);
        i1.setUnitPrice(new BigDecimal("100.00"));

        AdminInvoiceItemDto i2 = new AdminInvoiceItemDto();
        i2.setItemName("Consultation");
        i2.setQuantity(1);
        i2.setUnitPrice(new BigDecimal("300.00"));

        req.setItems(List.of(i1, i2));

        when(invoiceRepository.save(any(AdminInvoice.class))).thenAnswer(inv -> inv.getArgument(0));

        AdminInvoiceDto result = service.createInvoice(req);

        assertEquals(500.0, result.getSubtotalAmount()); // 2*100 + 1*300
    }

    // ─── lockInvoice ─────────────────────────────────────────────────────────

    @Test
    void testLockInvoice_PendingInvoiceLocksSuccessfully() {
        AdminInvoice inv = basicInvoice("Pending");
        when(invoiceRepository.findById(1L)).thenReturn(Optional.of(inv));
        when(invoiceRepository.save(any(AdminInvoice.class))).thenAnswer(a -> a.getArgument(0));

        AdminInvoiceDto result = service.lockInvoice(1L);

        assertEquals("Locked", result.getStatus());
        verify(notificationRepository, times(1)).save(any(AdminNotification.class));
    }

    @Test
    void testLockInvoice_AlreadyLockedThrowsConflict() {
        AdminInvoice inv = basicInvoice("Locked");
        when(invoiceRepository.findById(1L)).thenReturn(Optional.of(inv));

        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> service.lockInvoice(1L));
        assertEquals(HttpStatus.CONFLICT, ex.getStatusCode());
    }

    @Test
    void testLockInvoice_PaidInvoiceThrowsConflict() {
        AdminInvoice inv = basicInvoice("Paid");
        when(invoiceRepository.findById(1L)).thenReturn(Optional.of(inv));

        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> service.lockInvoice(1L));
        assertEquals(HttpStatus.CONFLICT, ex.getStatusCode());
    }

    @Test
    void testLockInvoice_NotFoundThrows404() {
        when(invoiceRepository.findById(99L)).thenReturn(Optional.empty());

        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> service.lockInvoice(99L));
        assertEquals(HttpStatus.NOT_FOUND, ex.getStatusCode());
    }

    // ─── processPayment ───────────────────────────────────────────────────────

    @Test
    void testProcessPayment_FullPaymentSetsStatusPaid() {
        AdminInvoice inv = basicInvoice("Locked");
        when(invoiceRepository.findById(1L)).thenReturn(Optional.of(inv));

        AdminTransaction tx = new AdminTransaction();
        tx.setId(5L);
        tx.setTransactionId("TXN-TEST01");
        tx.setInvoice(inv);
        tx.setAmount(new BigDecimal("1000.00"));
        when(transactionRepository.save(any(AdminTransaction.class))).thenReturn(tx);
        when(invoiceRepository.save(any(AdminInvoice.class))).thenAnswer(a -> a.getArgument(0));

        service.processPayment(1L, paymentReq(1000.00));

        assertEquals("Paid", inv.getStatus());
        assertNotNull(inv.getPaidAt());
    }

    @Test
    void testProcessPayment_PartialPaymentSetsPartiallyPaid() {
        AdminInvoice inv = basicInvoice("Locked");
        when(invoiceRepository.findById(1L)).thenReturn(Optional.of(inv));

        AdminTransaction tx = new AdminTransaction();
        tx.setId(6L);
        tx.setTransactionId("TXN-TEST02");
        tx.setInvoice(inv);
        tx.setAmount(new BigDecimal("400.00"));
        when(transactionRepository.save(any(AdminTransaction.class))).thenReturn(tx);
        when(invoiceRepository.save(any(AdminInvoice.class))).thenAnswer(a -> a.getArgument(0));

        service.processPayment(1L, paymentReq(400.00));

        assertEquals("Partially Paid", inv.getStatus());
        assertEquals(0, inv.getBalanceDue().compareTo(new BigDecimal("600.00")));
    }

    @Test
    void testProcessPayment_ZeroAmountThrowsBadRequest() {
        AdminInvoice inv = basicInvoice("Locked");
        when(invoiceRepository.findById(1L)).thenReturn(Optional.of(inv));

        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> service.processPayment(1L, paymentReq(0)));
        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatusCode());
        assertEquals("Payment amount must be greater than zero.", ex.getReason());
    }

    @Test
    void testProcessPayment_ExceedsBalanceDueThrowsBadRequest() {
        AdminInvoice inv = basicInvoice("Locked");
        when(invoiceRepository.findById(1L)).thenReturn(Optional.of(inv));

        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> service.processPayment(1L, paymentReq(9999.00)));
        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatusCode());
        assertEquals("Payment amount exceeds balance due.", ex.getReason());
    }

    @Test
    void testProcessPayment_AlreadyPaidThrowsConflict() {
        AdminInvoice inv = basicInvoice("Paid");
        when(invoiceRepository.findById(1L)).thenReturn(Optional.of(inv));

        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> service.processPayment(1L, paymentReq(100)));
        assertEquals(HttpStatus.CONFLICT, ex.getStatusCode());
    }

    @Test
    void testProcessPayment_CancelledInvoiceThrowsConflict() {
        AdminInvoice inv = basicInvoice("Cancelled");
        when(invoiceRepository.findById(1L)).thenReturn(Optional.of(inv));

        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> service.processPayment(1L, paymentReq(100)));
        assertEquals(HttpStatus.CONFLICT, ex.getStatusCode());
    }

    // ─── processRefund ────────────────────────────────────────────────────────

    @Test
    void testProcessRefund_ValidRefundSucceeds() {
        AdminInvoice inv = basicInvoice("Paid");
        inv.setAmountPaid(new BigDecimal("1000.00"));
        inv.setAmountRefunded(BigDecimal.ZERO);

        when(invoiceRepository.findById(1L)).thenReturn(Optional.of(inv));

        AdminTransaction tx = new AdminTransaction();
        tx.setId(7L);
        tx.setTransactionId("REF-TEST01");
        tx.setInvoice(inv);
        tx.setAmount(new BigDecimal("200.00"));
        when(transactionRepository.save(any(AdminTransaction.class))).thenReturn(tx);
        when(invoiceRepository.save(any(AdminInvoice.class))).thenAnswer(a -> a.getArgument(0));

        TransactionRequestDto req = paymentReq(200.00);
        AdminTransactionDto result = service.processRefund(1L, req, "Customer request");

        assertNotNull(result);
        assertEquals(0, inv.getAmountRefunded().compareTo(new BigDecimal("200.00")));
    }

    @Test
    void testProcessRefund_ZeroAmountThrowsBadRequest() {
        AdminInvoice inv = basicInvoice("Paid");
        inv.setAmountPaid(new BigDecimal("1000.00"));
        inv.setAmountRefunded(BigDecimal.ZERO);
        when(invoiceRepository.findById(1L)).thenReturn(Optional.of(inv));

        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> service.processRefund(1L, paymentReq(0), "reason"));
        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatusCode());
        assertEquals("Refund amount must be greater than zero.", ex.getReason());
    }

    @Test
    void testProcessRefund_ExceedsRefundableBalanceThrowsBadRequest() {
        AdminInvoice inv = basicInvoice("Paid");
        inv.setAmountPaid(new BigDecimal("500.00"));
        inv.setAmountRefunded(BigDecimal.ZERO);
        when(invoiceRepository.findById(1L)).thenReturn(Optional.of(inv));

        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> service.processRefund(1L, paymentReq(999.00), "reason"));
        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatusCode());
        assertEquals("Refund amount exceeds refundable balance.", ex.getReason());
    }

    // ─── updateBillingDetails ─────────────────────────────────────────────────

    @Test
    void testUpdateBillingDetails_LockedInvoiceThrowsConflict() {
        AdminInvoice inv = basicInvoice("Locked");
        when(invoiceRepository.findById(1L)).thenReturn(Optional.of(inv));

        BillingRequestDto req = new BillingRequestDto();
        req.setDiscountPercentage(new BigDecimal("10"));

        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> service.updateBillingDetails(1L, req));
        assertEquals(HttpStatus.CONFLICT, ex.getStatusCode());
        assertEquals("Cannot edit a locked, paid, or cancelled invoice.", ex.getReason());
    }

    @Test
    void testUpdateBillingDetails_PendingInvoiceAppliesDiscount() {
        AdminInvoice inv = basicInvoice("Pending");
        when(invoiceRepository.findById(1L)).thenReturn(Optional.of(inv));
        when(invoiceRepository.save(any(AdminInvoice.class))).thenAnswer(a -> a.getArgument(0));

        BillingRequestDto req = new BillingRequestDto();
        req.setDiscountFixed(new BigDecimal("100.00"));

        AdminInvoiceDto result = service.updateBillingDetails(1L, req);

        assertNotNull(result);
        verify(invoiceRepository, times(1)).save(any(AdminInvoice.class));
    }

    // ─── refreshOverdueInvoices ───────────────────────────────────────────────

    @Test
    void testRefreshOverdueInvoices_MarksNewlyOverdueInvoices() {
        AdminInvoice overdue = basicInvoice("Pending");
        overdue.setInvoiceNumber("INV-OVER01");

        when(invoiceRepository.findNewlyOverdueInvoices()).thenReturn(List.of(overdue));
        when(invoiceRepository.saveAll(anyList())).thenAnswer(a -> a.getArgument(0));

        service.refreshOverdueInvoices();

        assertEquals("Overdue", overdue.getStatus());
        verify(invoiceRepository, times(1)).saveAll(anyList());
        verify(notificationRepository, times(1)).save(any(AdminNotification.class));
    }

    @Test
    void testRefreshOverdueInvoices_NoOverdueInvoicesDoesNothing() {
        when(invoiceRepository.findNewlyOverdueInvoices()).thenReturn(Collections.emptyList());

        service.refreshOverdueInvoices();

        verify(invoiceRepository, never()).saveAll(anyList());
        verify(notificationRepository, never()).save(any());
    }
}
