
package com.jay.SubscriptionTracker.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import com.jay.SubscriptionTracker.model.Subscription;

public interface SubscriptionRepository extends JpaRepository<Subscription, Long> {

}
