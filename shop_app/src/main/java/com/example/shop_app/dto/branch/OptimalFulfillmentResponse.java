package com.example.shop_app.dto.branch;

import java.util.List;

public class OptimalFulfillmentResponse {
    private BranchResponseDto selectedBranch;
    private Double distanceKm;
    private String fulfillmentStatus; // OPTIMAL, PARTIAL_STOCK, OUT_OF_STOCK
    private String message;
    private List<BranchFulfillmentDto> branchOptions;

    public OptimalFulfillmentResponse() {
    }

    public BranchResponseDto getSelectedBranch() {
        return selectedBranch;
    }

    public void setSelectedBranch(BranchResponseDto selectedBranch) {
        this.selectedBranch = selectedBranch;
    }

    public Double getDistanceKm() {
        return distanceKm;
    }

    public void setDistanceKm(Double distanceKm) {
        this.distanceKm = distanceKm;
    }

    public String getFulfillmentStatus() {
        return fulfillmentStatus;
    }

    public void setFulfillmentStatus(String fulfillmentStatus) {
        this.fulfillmentStatus = fulfillmentStatus;
    }

    public String getMessage() {
        return message;
    }

    public void setMessage(String message) {
        this.message = message;
    }

    public List<BranchFulfillmentDto> getBranchOptions() {
        return branchOptions;
    }

    public void setBranchOptions(List<BranchFulfillmentDto> branchOptions) {
        this.branchOptions = branchOptions;
    }
}
