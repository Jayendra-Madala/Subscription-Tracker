
package com.jay.SubscriptionTracker.service;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.jay.SubscriptionTracker.dto.PaymentRequest;
import com.jay.SubscriptionTracker.model.Payment;
import com.jay.SubscriptionTracker.model.Subscription;
import com.jay.SubscriptionTracker.repository.PaymentRepository;
import com.jay.SubscriptionTracker.repository.SubscriptionRepository;

@Service
public class PaymentService {

    @Autowired
    private PaymentRepository paymentRepository;

    @Autowired
    private SubscriptionRepository subscriptionRepository;

    // Create payment
    public Payment savePayment(PaymentRequest request) {

        Subscription subscription = subscriptionRepository
                .findById(request.getSubscriptionId())
                .orElseThrow(() -> new RuntimeException("Subscription not found"));

        Payment payment = new Payment();

        payment.setAmountPaid(request.getAmountPaid());
        payment.setPaymentDate(request.getPaymentDate());
        payment.setPaymentStatus(request.getPaymentStatus());
        payment.setSubscription(subscription);

        return paymentRepository.save(payment);
    }

    // Get all payments
    public List<Payment> getAllPayments() {
        return paymentRepository.findAll();
    }

    // Get payment by ID
    public Payment getPaymentById(Long id) {
        return paymentRepository.findById(id).orElse(null);
    }

    // Update payment
    public Payment updatePayment(Long id, PaymentRequest request) {

        Payment existingPayment = paymentRepository.findById(id)
                .orElse(null);

        if (existingPayment == null) {
            return null;
        }

        Subscription subscription = subscriptionRepository
                .findById(request.getSubscriptionId())
                .orElseThrow(() -> new RuntimeException("Subscription not found"));

        existingPayment.setAmountPaid(request.getAmountPaid());
        existingPayment.setPaymentDate(request.getPaymentDate());
        existingPayment.setPaymentStatus(request.getPaymentStatus());
        existingPayment.setSubscription(subscription);

        return paymentRepository.save(existingPayment);
    }

    // Delete payment
    public void deletePayment(Long id) {
        paymentRepository.deleteById(id);
    }
}
