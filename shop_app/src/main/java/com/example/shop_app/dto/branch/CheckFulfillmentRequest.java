package com.example.shop_app.dto.branch;

import java.util.List;

public class CheckFulfillmentRequest {
    private Double latitude;
    private Double longitude;
    private String address;
    private List<CartCheckItemDto> items;

    public CheckFulfillmentRequest() {
    }

    public Double getLatitude() {
        return latitude;
    }

    public void setLatitude(Double latitude) {
        this.latitude = latitude;
    }

    public Double getLongitude() {
        return longitude;
    }

    public void setLongitude(Double longitude) {
        this.longitude = longitude;
    }

    public String getAddress() {
        return address;
    }

    public void setAddress(String address) {
        this.address = address;
    }

    public List<CartCheckItemDto> getItems() {
        return items;
    }

    public void setItems(List<CartCheckItemDto> items) {
        this.items = items;
    }
}
