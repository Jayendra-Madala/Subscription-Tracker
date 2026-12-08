
package com.jay.SubscriptionTracker.controller;

import java.util.List;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import jakarta.validation.Valid;

import com.jay.SubscriptionTracker.dto.SubscriptionRequest;
import com.jay.SubscriptionTracker.dto.SubscriptionResponse;
import com.jay.SubscriptionTracker.model.Subscription;
import com.jay.SubscriptionTracker.service.SubscriptionService;

@RestController
@RequestMapping("/api/subscriptions")
public class SubscriptionController {

    @Autowired
    private SubscriptionService subscriptionService;

    // Create subscription
    @PostMapping
    public SubscriptionResponse saveSubscription(
            @Valid @RequestBody SubscriptionRequest request) {

        Subscription subscription =
                subscriptionService.saveSubscription(request);

        return convertToResponse(subscription);
    }

    // Get all subscriptions
    @GetMapping
    public List<SubscriptionResponse> getAllSubscriptions() {

        return subscriptionService.getAllSubscriptions()
                .stream()
                .map(this::convertToResponse)
                .collect(Collectors.toList());
    }

    // Get subscription by ID
    @GetMapping("/{id}")
    public ResponseEntity<SubscriptionResponse> getSubscriptionById(
            @PathVariable Long id) {

        Subscription subscription =
                subscriptionService.getSubscriptionById(id);

        if (subscription == null) {
            return ResponseEntity.notFound().build();
        }

        return ResponseEntity.ok(convertToResponse(subscription));
    }

    // Update subscription
    @PutMapping("/{id}")
    public ResponseEntity<SubscriptionResponse> updateSubscription(
            @PathVariable Long id,
            @Valid @RequestBody SubscriptionRequest request) {

        Subscription subscription =
                subscriptionService.updateSubscription(id, request);

        if (subscription == null) {
            return ResponseEntity.notFound().build();
        }

        return ResponseEntity.ok(convertToResponse(subscription));
    }

    // Delete subscription
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteSubscription(
            @PathVariable Long id) {

        if (subscriptionService.getSubscriptionById(id) == null) {
            return ResponseEntity.notFound().build();
        }

        subscriptionService.deleteSubscription(id);

        return ResponseEntity.noContent().build();
    }

    // Convert Subscription entity to SubscriptionResponse
    private SubscriptionResponse convertToResponse(Subscription subscription) {

        SubscriptionResponse response = new SubscriptionResponse();

        response.setSubscriptionId(subscription.getSubscriptionId());
        response.setServiceName(subscription.getServiceName());
        response.setCategory(subscription.getCategory());
        response.setAmount(subscription.getAmount());
        response.setBillingCycle(subscription.getBillingCycle());
        response.setStartDate(subscription.getStartDate());
        response.setNextPaymentDate(subscription.getNextPaymentDate());
        response.setStatus(subscription.getStatus());
        response.setUserId(subscription.getUser().getUserId());

        // Usage tracking information
        response.setLastUsedDate(subscription.getLastUsedDate());
        response.setUsageStatus(subscription.getUsageStatus());

        return response;
    }
}
