package com.example.shop_app.response;

import com.example.shop_app.entity.Product;
import java.util.List;

public class RecommendationResponseDto {
    private String strategy;
    private String title;
    private String subtitle;
    private List<Product> products;

    public RecommendationResponseDto() {
    }

    public RecommendationResponseDto(String strategy, String title, String subtitle, List<Product> products) {
        this.strategy = strategy;
        this.title = title;
        this.subtitle = subtitle;
        this.products = products;
    }

    public String getStrategy() {
        return strategy;
    }

    public void setStrategy(String strategy) {
        this.strategy = strategy;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getSubtitle() {
        return subtitle;
    }

    public void setSubtitle(String subtitle) {
        this.subtitle = subtitle;
    }

    public List<Product> getProducts() {
        return products;
    }

    public void setProducts(List<Product> products) {
        this.products = products;
    }
}
