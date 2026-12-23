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

    /** Ảnh đính kèm dạng base64 (không bao gồm prefix data:image/...;base64,) cho Visual Search */
    private String imageBase64;

    /** MIME type của ảnh (ví dụ: image/jpeg, image/png) */
    private String imageMimeType;
}
