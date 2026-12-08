
package com.jay.SubscriptionTracker.service;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.jay.SubscriptionTracker.dto.SubscriptionRequest;
import com.jay.SubscriptionTracker.model.Subscription;
import com.jay.SubscriptionTracker.model.User;
import com.jay.SubscriptionTracker.repository.SubscriptionRepository;
import com.jay.SubscriptionTracker.repository.UserRepository;

@Service
public class SubscriptionService {

    @Autowired
    private SubscriptionRepository subscriptionRepository;

    @Autowired
    private UserRepository userRepository;

    // Create subscription
    public Subscription saveSubscription(SubscriptionRequest request) {

        User user = userRepository.findById(request.getUserId())
                .orElseThrow(() -> new RuntimeException("User not found"));

        Subscription subscription = new Subscription();

        subscription.setServiceName(request.getServiceName());
        subscription.setCategory(request.getCategory());
        subscription.setAmount(request.getAmount());
        subscription.setBillingCycle(request.getBillingCycle());
        subscription.setStartDate(request.getStartDate());
        subscription.setNextPaymentDate(request.getNextPaymentDate());
        subscription.setStatus(request.getStatus());
        subscription.setUser(user);

        // Usage tracking
        subscription.setLastUsedDate(request.getLastUsedDate());
        subscription.setUsageStatus(
                request.getUsageStatus() == null
                        ? "Not Used"
                        : request.getUsageStatus()
        );

        return subscriptionRepository.save(subscription);
    }

    // Get all subscriptions
    public List<Subscription> getAllSubscriptions() {
        return subscriptionRepository.findAll();
    }

    // Get subscription by ID
    public Subscription getSubscriptionById(Long id) {
        return subscriptionRepository.findById(id).orElse(null);
    }

    // Update subscription
    public Subscription updateSubscription(Long id, SubscriptionRequest request) {

        Subscription existingSubscription = subscriptionRepository.findById(id)
                .orElse(null);

        if (existingSubscription == null) {
            return null;
        }

        User user = userRepository.findById(request.getUserId())
                .orElseThrow(() -> new RuntimeException("User not found"));

        existingSubscription.setServiceName(request.getServiceName());
        existingSubscription.setCategory(request.getCategory());
        existingSubscription.setAmount(request.getAmount());
        existingSubscription.setBillingCycle(request.getBillingCycle());
        existingSubscription.setStartDate(request.getStartDate());
        existingSubscription.setNextPaymentDate(request.getNextPaymentDate());
        existingSubscription.setStatus(request.getStatus());
        existingSubscription.setUser(user);

        // Update usage tracking
        existingSubscription.setLastUsedDate(request.getLastUsedDate());

        if (request.getUsageStatus() != null) {
            existingSubscription.setUsageStatus(request.getUsageStatus());
        }

        return subscriptionRepository.save(existingSubscription);
    }

    // Delete subscription
    public void deleteSubscription(Long id) {
        subscriptionRepository.deleteById(id);
    }
}
