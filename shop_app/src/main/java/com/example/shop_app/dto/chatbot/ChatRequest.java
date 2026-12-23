package com.example.shop_app.dto.chatbot;

import lombok.*;

/**
 * Request gửi từ frontend lên backend để chat với AI.
 */
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class ChatRequest {

    /** UUID của session chat (do frontend tạo, lưu trong sessionStorage) */
    private String sessionId;

    /** Tin nhắn của user */
    private String message;

    /** ID của user đang login (null nếu khách vãng lai) */
    private Long userId;

    /** Username hiển thị */
    private String username;
}
