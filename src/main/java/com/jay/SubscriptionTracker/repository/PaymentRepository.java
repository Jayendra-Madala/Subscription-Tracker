
package com.jay.SubscriptionTracker.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import com.jay.SubscriptionTracker.model.Payment;

public interface PaymentRepository extends JpaRepository<Payment, Long> {

}
