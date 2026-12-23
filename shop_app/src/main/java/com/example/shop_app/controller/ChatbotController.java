package com.example.shop_app.controller;

import com.example.shop_app.dto.chatbot.ChatRequest;
import com.example.shop_app.dto.chatbot.ChatResponse;
import com.example.shop_app.entity.ChatLog;
import com.example.shop_app.response.ApiResponse;
import com.example.shop_app.service.GeminiChatService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/chatbot")
@RequiredArgsConstructor
@Slf4j
public class ChatbotController {

    private final GeminiChatService geminiChatService;

    /**
     * POST /api/v1/chatbot/chat
     * Nhận tin nhắn từ user, trả về phản hồi từ AI.
     * 
     * Body: { "sessionId": "uuid", "message": "...", "userId": 1, "username": "..." }
     */
    @PostMapping("/chat")
    public ResponseEntity<ChatResponse> chat(@RequestBody ChatRequest request) {
        // Nếu chưa có sessionId thì tạo mới
        if (request.getSessionId() == null || request.getSessionId().isBlank()) {
            request.setSessionId(UUID.randomUUID().toString());
        }

        log.info("Chat request - session: {}, user: {}, message: {}",
                request.getSessionId(), request.getUsername(), request.getMessage());

        ChatResponse response = geminiChatService.chat(request);
        return ResponseEntity.ok(response);
    }

    /**
     * POST /api/v1/chatbot/close-session
     * Đóng session khi user logout.
     * 
     * Body: { "sessionId": "uuid" }
     */
    @PostMapping("/close-session")
    public ResponseEntity<ApiResponse<String>> closeSession(@RequestBody ChatRequest request) {
        geminiChatService.closeSession(request.getSessionId());
        return ResponseEntity.ok(new ApiResponse<>("Session closed", request.getSessionId()));
    }

    /**
     * GET /api/v1/chatbot/history/{sessionId}
     * Lấy lịch sử chat của một session.
     */
    @GetMapping("/history/{sessionId}")
    public ResponseEntity<ApiResponse<List<ChatLog>>> getHistory(@PathVariable String sessionId) {
        List<ChatLog> history = geminiChatService.getSessionHistory(sessionId);
        return ResponseEntity.ok(new ApiResponse<>("History found", history));
    }
}
