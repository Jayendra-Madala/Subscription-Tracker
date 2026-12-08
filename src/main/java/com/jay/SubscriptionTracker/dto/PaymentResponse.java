
package com.jay.SubscriptionTracker.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

public class PaymentResponse {

    private Long paymentId;
    private BigDecimal amountPaid;
    private LocalDate paymentDate;
    private String paymentStatus;
    private Long subscriptionId;

    public PaymentResponse() {
    }

    public PaymentResponse(Long paymentId, BigDecimal amountPaid,
            LocalDate paymentDate, String paymentStatus,
            Long subscriptionId) {

        this.paymentId = paymentId;
        this.amountPaid = amountPaid;
        this.paymentDate = paymentDate;
        this.paymentStatus = paymentStatus;
        this.subscriptionId = subscriptionId;
    }

    public Long getPaymentId() {
        return paymentId;
    }

    public void setPaymentId(Long paymentId) {
        this.paymentId = paymentId;
    }

    public BigDecimal getAmountPaid() {
        return amountPaid;
    }

    public void setAmountPaid(BigDecimal amountPaid) {
        this.amountPaid = amountPaid;
    }

    public LocalDate getPaymentDate() {
        return paymentDate;
    }

    public void setPaymentDate(LocalDate paymentDate) {
        this.paymentDate = paymentDate;
    }

    public String getPaymentStatus() {
        return paymentStatus;
    }

    public void setPaymentStatus(String paymentStatus) {
        this.paymentStatus = paymentStatus;
    }

    public Long getSubscriptionId() {
        return subscriptionId;
    }

    public void setSubscriptionId(Long subscriptionId) {
        this.subscriptionId = subscriptionId;
    }
}
