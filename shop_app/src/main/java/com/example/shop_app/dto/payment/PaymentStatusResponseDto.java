package com.example.shop_app.dto.payment;

public class PaymentStatusResponseDto {
    private Integer orderId;
    private String paymentStatus;
    private Integer orderStatus;
    private Boolean isPaid;
    private String message;

    public PaymentStatusResponseDto() {
    }

    public PaymentStatusResponseDto(Integer orderId, String paymentStatus, Integer orderStatus, Boolean isPaid, String message) {
        this.orderId = orderId;
        this.paymentStatus = paymentStatus;
        this.orderStatus = orderStatus;
        this.isPaid = isPaid;
        this.message = message;
    }

    public Integer getOrderId() {
        return orderId;
    }

    public void setOrderId(Integer orderId) {
        this.orderId = orderId;
    }

    public String getPaymentStatus() {
        return paymentStatus;
    }

    public void setPaymentStatus(String paymentStatus) {
        this.paymentStatus = paymentStatus;
    }

    public Integer getOrderStatus() {
        return orderStatus;
    }

    public void setOrderStatus(Integer orderStatus) {
        this.orderStatus = orderStatus;
    }

    public Boolean getIsPaid() {
        return isPaid;
    }

    public void setIsPaid(Boolean isPaid) {
        this.isPaid = isPaid;
    }

    public String getMessage() {
        return message;
    }

    public void setMessage(String message) {
        this.message = message;
    }
}
