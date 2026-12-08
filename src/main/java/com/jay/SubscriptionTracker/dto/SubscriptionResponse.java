
package com.jay.SubscriptionTracker.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

public class SubscriptionResponse {

    private Long subscriptionId;
    private String serviceName;
    private String category;
    private BigDecimal amount;
    private String billingCycle;
    private LocalDate startDate;
    private LocalDate nextPaymentDate;
    private String status;
    private Long userId;

    // Usage tracking fields
    private LocalDate lastUsedDate;
    private String usageStatus;

    public SubscriptionResponse() {
    }

    public SubscriptionResponse(Long subscriptionId,
            String serviceName, String category,
            BigDecimal amount, String billingCycle,
            LocalDate startDate, LocalDate nextPaymentDate,
            String status, Long userId,
            LocalDate lastUsedDate, String usageStatus) {

        this.subscriptionId = subscriptionId;
        this.serviceName = serviceName;
        this.category = category;
        this.amount = amount;
        this.billingCycle = billingCycle;
        this.startDate = startDate;
        this.nextPaymentDate = nextPaymentDate;
        this.status = status;
        this.userId = userId;
        this.lastUsedDate = lastUsedDate;
        this.usageStatus = usageStatus;
    }

    public Long getSubscriptionId() {
        return subscriptionId;
    }

    public void setSubscriptionId(Long subscriptionId) {
        this.subscriptionId = subscriptionId;
    }

    public String getServiceName() {
        return serviceName;
    }

    public void setServiceName(String serviceName) {
        this.serviceName = serviceName;
    }

    public String getCategory() {
        return category;
    }

    public void setCategory(String category) {
        this.category = category;
    }

    public BigDecimal getAmount() {
        return amount;
    }

    public void setAmount(BigDecimal amount) {
        this.amount = amount;
    }

    public String getBillingCycle() {
        return billingCycle;
    }

    public void setBillingCycle(String billingCycle) {
        this.billingCycle = billingCycle;
    }

    public LocalDate getStartDate() {
        return startDate;
    }

    public void setStartDate(LocalDate startDate) {
        this.startDate = startDate;
    }

    public LocalDate getNextPaymentDate() {
        return nextPaymentDate;
    }

    public void setNextPaymentDate(LocalDate nextPaymentDate) {
        this.nextPaymentDate = nextPaymentDate;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public Long getUserId() {
        return userId;
    }

    public void setUserId(Long userId) {
        this.userId = userId;
    }

    public LocalDate getLastUsedDate() {
        return lastUsedDate;
    }

    public void setLastUsedDate(LocalDate lastUsedDate) {
        this.lastUsedDate = lastUsedDate;
    }

    public String getUsageStatus() {
        return usageStatus;
    }

    public void setUsageStatus(String usageStatus) {
        this.usageStatus = usageStatus;
    }
}
