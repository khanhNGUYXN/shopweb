package com.example.shop_app.dto.chatbot;

import lombok.*;

/**
 * Thông tin sản phẩm gợi ý trả về kèm phản hồi chatbot.
 */
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class ProductSuggestionDto {
    private Integer id;
    private String name;
    private Double price;
    private String thumbnail;
    private String categoryName;
}
