package com.example.shop_app.dto.chatbot;

import lombok.*;
import java.util.List;

/**
 * Response trả về từ backend sau khi AI xử lý.
 */
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class ChatResponse {

    /** Phản hồi từ AI */
    private String reply;

    /** ID session (để frontend lưu lại nếu chưa có) */
    private String sessionId;

    /** Có lỗi không */
    private boolean error;

    /** Thông báo lỗi (nếu có) */
    private String errorMessage;

    /** Danh sách sản phẩm gợi ý từ DB (AI Stylist / Visual Search) */
    private List<ProductSuggestionDto> products;
}
