package com.example.shop_app.dto.payment;

import java.math.BigDecimal;

public class QrPaymentResponseDto {
    private Integer orderId;
    private BigDecimal amount;
    private String qrUrl;
    private String bankId;
    private String accountNo;
    private String accountName;
    private String description;
    private String paymentStatus;
    private String transactionId;
    private Long expiresInSeconds;

    public QrPaymentResponseDto() {
    }

    public QrPaymentResponseDto(Integer orderId, BigDecimal amount, String qrUrl, String bankId, String accountNo, String accountName, String description, String paymentStatus, String transactionId, Long expiresInSeconds) {
        this.orderId = orderId;
        this.amount = amount;
        this.qrUrl = qrUrl;
        this.bankId = bankId;
        this.accountNo = accountNo;
        this.accountName = accountName;
        this.description = description;
        this.paymentStatus = paymentStatus;
        this.transactionId = transactionId;
        this.expiresInSeconds = expiresInSeconds;
    }

    public Integer getOrderId() {
        return orderId;
    }

    public void setOrderId(Integer orderId) {
        this.orderId = orderId;
    }

    public BigDecimal getAmount() {
        return amount;
    }

    public void setAmount(BigDecimal amount) {
        this.amount = amount;
    }

    public String getQrUrl() {
        return qrUrl;
    }

    public void setQrUrl(String qrUrl) {
        this.qrUrl = qrUrl;
    }

    public String getBankId() {
        return bankId;
    }

    public void setBankId(String bankId) {
        this.bankId = bankId;
    }

    public String getAccountNo() {
        return accountNo;
    }

    public void setAccountNo(String accountNo) {
        this.accountNo = accountNo;
    }

    public String getAccountName() {
        return accountName;
    }

    public void setAccountName(String accountName) {
        this.accountName = accountName;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public String getPaymentStatus() {
        return paymentStatus;
    }

    public void setPaymentStatus(String paymentStatus) {
        this.paymentStatus = paymentStatus;
    }

    public String getTransactionId() {
        return transactionId;
    }

    public void setTransactionId(String transactionId) {
        this.transactionId = transactionId;
    }

    public Long getExpiresInSeconds() {
        return expiresInSeconds;
    }

    public void setExpiresInSeconds(Long expiresInSeconds) {
        this.expiresInSeconds = expiresInSeconds;
    }
}
