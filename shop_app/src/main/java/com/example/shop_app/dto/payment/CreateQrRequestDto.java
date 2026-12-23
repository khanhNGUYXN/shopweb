package com.example.shop_app.dto.payment;

public class CreateQrRequestDto {
    private Integer orderId;

    public CreateQrRequestDto() {
    }

    public CreateQrRequestDto(Integer orderId) {
        this.orderId = orderId;
    }

    public Integer getOrderId() {
        return orderId;
    }

    public void setOrderId(Integer orderId) {
        this.orderId = orderId;
    }
}
