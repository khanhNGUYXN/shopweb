package com.example.shop_app.dto.branch;

import java.util.List;

public class BranchFulfillmentDto {
    private BranchResponseDto branch;
    private Double distanceKm;
    private boolean hasFullStock;
    private int availableProductCount;
    private int totalRequestedProductCount;
    private String statusMessage;

    public BranchFulfillmentDto() {
    }

    public BranchFulfillmentDto(BranchResponseDto branch, Double distanceKm, boolean hasFullStock, int availableProductCount, int totalRequestedProductCount, String statusMessage) {
        this.branch = branch;
        this.distanceKm = distanceKm;
        this.hasFullStock = hasFullStock;
        this.availableProductCount = availableProductCount;
        this.totalRequestedProductCount = totalRequestedProductCount;
        this.statusMessage = statusMessage;
    }

    public BranchResponseDto getBranch() {
        return branch;
    }

    public void setBranch(BranchResponseDto branch) {
        this.branch = branch;
    }

    public Double getDistanceKm() {
        return distanceKm;
    }

    public void setDistanceKm(Double distanceKm) {
        this.distanceKm = distanceKm;
    }

    public boolean isHasFullStock() {
        return hasFullStock;
    }

    public void setHasFullStock(boolean hasFullStock) {
        this.hasFullStock = hasFullStock;
    }

    public int getAvailableProductCount() {
        return availableProductCount;
    }

    public void setAvailableProductCount(int availableProductCount) {
        this.availableProductCount = availableProductCount;
    }

    public int getTotalRequestedProductCount() {
        return totalRequestedProductCount;
    }

    public void setTotalRequestedProductCount(int totalRequestedProductCount) {
        this.totalRequestedProductCount = totalRequestedProductCount;
    }

    public String getStatusMessage() {
        return statusMessage;
    }

    public void setStatusMessage(String statusMessage) {
        this.statusMessage = statusMessage;
    }
}
