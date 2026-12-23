package com.example.shop_app.dto.review;

public class ReviewRequestDto {
    private Integer productId;
    private Integer rating;
    private String comment;
    private String userName;
    private Boolean isAnonymous;

    public ReviewRequestDto() {
    }

    public ReviewRequestDto(Integer productId, Integer rating, String comment, String userName, Boolean isAnonymous) {
        this.productId = productId;
        this.rating = rating;
        this.comment = comment;
        this.userName = userName;
        this.isAnonymous = isAnonymous;
    }

    public Integer getProductId() {
        return productId;
    }

    public void setProductId(Integer productId) {
        this.productId = productId;
    }

    public Integer getRating() {
        return rating;
    }

    public void setRating(Integer rating) {
        this.rating = rating;
    }

    public String getComment() {
        return comment;
    }

    public void setComment(String comment) {
        this.comment = comment;
    }

    public String getUserName() {
        return userName;
    }

    public void setUserName(String userName) {
        this.userName = userName;
    }

    public Boolean getIsAnonymous() {
        return isAnonymous;
    }

    public void setIsAnonymous(Boolean isAnonymous) {
        this.isAnonymous = isAnonymous;
    }
}
