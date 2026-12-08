
package com.jay.SubscriptionTracker.controller;

import java.util.List;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import jakarta.validation.Valid;

import com.jay.SubscriptionTracker.dto.PaymentRequest;
import com.jay.SubscriptionTracker.dto.PaymentResponse;
import com.jay.SubscriptionTracker.model.Payment;
import com.jay.SubscriptionTracker.service.PaymentService;

@RestController
@RequestMapping("/api/payments")
public class PaymentController {

    @Autowired
    private PaymentService paymentService;

    // Create payment
    @PostMapping
    public PaymentResponse savePayment(@Valid @RequestBody PaymentRequest request) {
        Payment payment = paymentService.savePayment(request);
        return convertToResponse(payment);
    }

    // Get all payments
    @GetMapping
    public List<PaymentResponse> getAllPayments() {
        return paymentService.getAllPayments()
                .stream()
                .map(this::convertToResponse)
                .collect(Collectors.toList());
    }

    // Get payment by ID
    @GetMapping("/{id}")
    public ResponseEntity<PaymentResponse> getPaymentById(@PathVariable Long id) {
        Payment payment = paymentService.getPaymentById(id);

        if (payment == null) {
            return ResponseEntity.notFound().build();
        }

        return ResponseEntity.ok(convertToResponse(payment));
    }

    // Update payment
    @PutMapping("/{id}")
    public ResponseEntity<PaymentResponse> updatePayment(
            @PathVariable Long id,
            @Valid @RequestBody PaymentRequest request) {

        Payment payment = paymentService.updatePayment(id, request);

        if (payment == null) {
            return ResponseEntity.notFound().build();
        }

        return ResponseEntity.ok(convertToResponse(payment));
    }

    // Delete payment
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deletePayment(@PathVariable Long id) {

        if (paymentService.getPaymentById(id) == null) {
            return ResponseEntity.notFound().build();
        }

        paymentService.deletePayment(id);
        return ResponseEntity.noContent().build();
    }

    // Convert Payment entity into PaymentResponse
    private PaymentResponse convertToResponse(Payment payment) {
        PaymentResponse response = new PaymentResponse();

        response.setPaymentId(payment.getPaymentId());
        response.setAmountPaid(payment.getAmountPaid());
        response.setPaymentDate(payment.getPaymentDate());
        response.setPaymentStatus(payment.getPaymentStatus());
        response.setSubscriptionId(
                payment.getSubscription().getSubscriptionId());

        return response;
    }
}
