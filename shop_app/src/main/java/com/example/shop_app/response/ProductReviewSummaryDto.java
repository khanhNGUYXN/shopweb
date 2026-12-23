package com.example.shop_app.response;

import java.util.List;

public class ProductReviewSummaryDto {
    private Integer productId;
    private Double averageRating;
    private Long totalReviews;
    private List<ReviewResponseDto> reviews;

    public ProductReviewSummaryDto() {
    }

    public ProductReviewSummaryDto(Integer productId, Double averageRating, Long totalReviews, List<ReviewResponseDto> reviews) {
        this.productId = productId;
        this.averageRating = averageRating;
        this.totalReviews = totalReviews;
        this.reviews = reviews;
    }

    public Integer getProductId() {
        return productId;
    }

    public void setProductId(Integer productId) {
        this.productId = productId;
    }

    public Double getAverageRating() {
        return averageRating;
    }

    public void setAverageRating(Double averageRating) {
        this.averageRating = averageRating;
    }

    public Long getTotalReviews() {
        return totalReviews;
    }

    public void setTotalReviews(Long totalReviews) {
        this.totalReviews = totalReviews;
    }

    public List<ReviewResponseDto> getReviews() {
        return reviews;
    }

    public void setReviews(List<ReviewResponseDto> reviews) {
        this.reviews = reviews;
    }
}
