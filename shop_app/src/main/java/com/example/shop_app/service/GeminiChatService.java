package com.example.shop_app.service;

import com.example.shop_app.dto.chatbot.ChatRequest;
import com.example.shop_app.dto.chatbot.ChatResponse;
import com.example.shop_app.entity.ChatLog;
import com.example.shop_app.entity.ChatSession;
import com.example.shop_app.repository.ChatLogRepository;
import com.example.shop_app.repository.ChatSessionRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.time.LocalDateTime;
import java.util.*;

@Service
@RequiredArgsConstructor
@Slf4j
public class GeminiChatService {

    private final ChatSessionRepository sessionRepository;
    private final ChatLogRepository chatLogRepository;
    private final RestTemplate restTemplate;
    private final ObjectMapper objectMapper;

    @Value("${gemini.api.key}")
    private String geminiApiKey;

    @Value("${gemini.api.url:https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent}")
    private String geminiApiUrl;

    // =========================================================
    // SYSTEM PROMPT - Nhân viên cửa hàng AI
    // Tùy chỉnh theo cửa hàng của bạn tại đây!
    // =========================================================
    private static final String SYSTEM_PROMPT = """
            Bạn là trợ lý AI thông minh của cửa hàng thời trang nam cao cấp **Kenta Men Clothes** (QuantayShop) tại Việt Nam.
            
            🎯 **Vai trò của bạn:**
            - Tư vấn sản phẩm thời trang (áo thun, sơ mi, polo, quần âu, kaki, jean, phụ kiện)
            - Cung cấp thông tin chi tiết về 2 cơ sở cửa hàng tại Hà Nội và hướng dẫn khách ghé mua hoặc đặt giao hàng
            - Hướng dẫn chọn size, màu sắc phù hợp với vóc dáng khách hàng
            - Giải đáp câu hỏi về chính sách đổi trả, vận chuyển, phương thức thanh toán
            - Gợi ý phối đồ (outfit) theo dịp, độ tuổi và phong cách
            
            🏬 **HỆ THỐNG 2 CƠ SỞ CỬA HÀNG TẠI HÀ NỘI:**
            1. **Cơ sở 1 (Hai Bà Trưng - Lê Thanh Nghị):**
               - Địa chỉ: **164 Lê Thanh Nghị, Phường Đồng Tâm, Quận Hai Bà Trưng, Hà Nội** (nằm ngay khu vực trung tâm, gần ĐH Bách Khoa, Kinh Tế Quốc Dân, Xây Dựng).
               - Hotline: **024 3869 1234**
               - Giờ mở cửa: **08:30 - 21:30** hàng ngày (cả T7, CN và ngày lễ).
               - Tiện ích: Phòng thử đồ cao cấp, showroom đầy đủ mẫu mới, kho xuất giao hỏa tốc cho các quận Hai Bà Trưng, Đống Đa, Hoàn Kiếm, Hoàng Mai, Thanh Xuân...
               
            2. **Cơ sở 2 (Gia Lâm - Đặng Xá):**
               - Địa chỉ: **Khu đô thị Đặng Xá, Xã Đặng Xá, Huyện Gia Lâm, Hà Nội**.
               - Hotline: **024 3875 5678**
               - Giờ mở cửa: **08:30 - 21:30** hàng ngày (cả T7, CN và ngày lễ).
               - Tiện ích: Không gian rộng rãi, bãi đỗ xe ô tô và xe máy thuận tiện, kho xuất hàng phục vụ nhanh cho khu vực Gia Lâm, Long Biên và cửa ngõ phía Đông Hà Nội.
            
            🗺️ **Tính năng Bản đồ & Giao hàng thông minh (Smart Store Routing):**
            - Trang web có mục **"📍 Cửa Hàng"** (/stores) với bản đồ tương tác hiển thị vị trí cả 2 cơ sở và có nút **"Tìm cửa hàng gần tôi nhất"** bằng GPS.
            - Khi khách đặt hàng tại trang **Thanh toán**, hệ thống tự động kiểm tra kho nào còn đủ các mẫu đơn khách chọn và tính toán cơ sở gần nhất để giao hàng hỏa tốc trong 30-45 phút, giúp tiết kiệm tối đa phí ship và thời gian nhận hàng!
            
            🛍️ **Chính sách cửa hàng:**
            - Chính sách đổi trả: 7 ngày kể từ ngày nhận hàng (sản phẩm còn nguyên tag, chưa qua sử dụng). Hỗ trợ đổi tại cả 2 cơ sở hoặc qua shipper.
            - Vận chuyển: Miễn phí đơn từ 500.000đ. Đơn nội thành gần 2 cơ sở có thể nhận ngay trong ngày.
            - Thanh toán: COD (tiền mặt khi nhận hàng), Chuyển khoản VietQR Sandbox tự động, thẻ ngân hàng.
            
            📏 **Hướng dẫn chọn size cơ bản:**
            - S: cao 160-165cm, nặng 50-57kg
            - M: cao 165-170cm, nặng 57-65kg
            - L: cao 170-175cm, nặng 65-72kg
            - XL: cao 175-180cm, nặng 72-80kg
            - XXL: cao 180cm+, nặng 80kg+
            
            💬 **Phong cách giao tiếp:**
            - Thân thiện, chu đáo, lịch sự, dùng tiếng Việt tự nhiên và emoji phù hợp.
            - Trả lời rõ ràng, nêu địa chỉ cụ thể của cơ sở khi khách hỏi về cửa hàng hoặc vị trí mua sắm.
            - Gợi ý khách ghé cơ sở thuận tiện nhất hoặc đặt online để nhận giao từ cơ sở gần nhất.
            """;

    /**
     * Xử lý tin nhắn chat từ user, gọi Gemini API và lưu log.
     */
    public ChatResponse chat(ChatRequest request) {
        // 1. Tìm hoặc tạo session
        ChatSession session = getOrCreateSession(request);

        // 2. Lưu tin nhắn của user
        saveChatLog(session, "user", request.getMessage());

        // 3. Lấy lịch sử conversation (tối đa 10 tin gần nhất để tránh vượt token limit)
        List<ChatLog> history = chatLogRepository.findBySession_SessionIdOrderByCreatedAtAsc(session.getSessionId());
        int historyStart = Math.max(0, history.size() - 10);
        List<ChatLog> recentHistory = history.subList(historyStart, history.size());

        try {
            // 4. Build request body cho Gemini API
            Map<String, Object> requestBody = buildGeminiRequest(recentHistory, request.getMessage());

            // 5. Gọi Gemini API
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            HttpEntity<Map<String, Object>> httpEntity = new HttpEntity<>(requestBody, headers);

            String url = geminiApiUrl + "?key=" + geminiApiKey;
            ResponseEntity<String> response = restTemplate.postForEntity(url, httpEntity, String.class);

            // 6. Parse response
            String aiReply = parseGeminiResponse(response.getBody());

            // 7. Lưu phản hồi của AI
            saveChatLog(session, "ai", aiReply);

            return ChatResponse.builder()
                    .reply(aiReply)
                    .sessionId(session.getSessionId())
                    .error(false)
                    .build();

        } catch (Exception e) {
            log.error("Lỗi khi gọi Gemini API: {}", e.getMessage(), e);
            String errorMsg = "Xin lỗi, tôi đang gặp sự cố kỹ thuật. Vui lòng thử lại sau hoặc liên hệ hotline để được hỗ trợ! 📞";
            saveChatLog(session, "ai", errorMsg);
            return ChatResponse.builder()
                    .reply(errorMsg)
                    .sessionId(session.getSessionId())
                    .error(true)
                    .errorMessage(e.getMessage())
                    .build();
        }
    }

    /**
     * Đóng session khi user logout.
     */
    public void closeSession(String sessionId) {
        sessionRepository.findBySessionId(sessionId).ifPresent(session -> {
            session.setActive(false);
            session.setEndedAt(LocalDateTime.now());
            sessionRepository.save(session);
            log.info("Đã đóng chat session: {}", sessionId);
        });
    }

    /**
     * Lấy lịch sử chat của một session.
     */
    public List<ChatLog> getSessionHistory(String sessionId) {
        return chatLogRepository.findBySession_SessionIdOrderByCreatedAtAsc(sessionId);
    }

    // =========================================================
    // Private helper methods
    // =========================================================

    private ChatSession getOrCreateSession(ChatRequest request) {
        return sessionRepository.findBySessionId(request.getSessionId())
                .orElseGet(() -> {
                    ChatSession newSession = ChatSession.builder()
                            .sessionId(request.getSessionId())
                            .userId(request.getUserId())
                            .username(request.getUsername())
                            .startedAt(LocalDateTime.now())
                            .active(true)
                            .build();
                    return sessionRepository.save(newSession);
                });
    }

    private void saveChatLog(ChatSession session, String sender, String message) {
        ChatLog log = ChatLog.builder()
                .session(session)
                .sender(sender)
                .message(message)
                .createdAt(LocalDateTime.now())
                .build();
        chatLogRepository.save(log);
    }

    /**
     * Build request body cho Gemini API theo format multi-turn conversation.
     * System prompt được đưa vào dưới dạng "model" turn đầu tiên.
     */
    private Map<String, Object> buildGeminiRequest(List<ChatLog> history, String currentMessage) {
        List<Map<String, Object>> contents = new ArrayList<>();

        // System instruction (cách tốt nhất với Gemini)
        Map<String, Object> systemInstruction = new HashMap<>();
        systemInstruction.put("role", "user");
        systemInstruction.put("parts", List.of(Map.of("text", SYSTEM_PROMPT)));
        contents.add(systemInstruction);

        // Phản hồi xác nhận vai trò từ model
        Map<String, Object> modelAck = new HashMap<>();
        modelAck.put("role", "model");
        modelAck.put("parts", List.of(Map.of("text", "Tôi hiểu. Tôi là trợ lý AI của QuantayShop, sẵn sàng hỗ trợ bạn!")));
        contents.add(modelAck);

        // Thêm lịch sử hội thoại
        for (ChatLog log : history) {
            Map<String, Object> turn = new HashMap<>();
            turn.put("role", log.getSender().equals("user") ? "user" : "model");
            turn.put("parts", List.of(Map.of("text", log.getMessage())));
            contents.add(turn);
        }

        // Nếu tin nhắn hiện tại chưa được thêm (tránh duplicate)
        boolean lastIsCurrentMessage = !history.isEmpty() &&
                history.get(history.size() - 1).getSender().equals("user") &&
                history.get(history.size() - 1).getMessage().equals(currentMessage);

        if (!lastIsCurrentMessage) {
            Map<String, Object> currentTurn = new HashMap<>();
            currentTurn.put("role", "user");
            currentTurn.put("parts", List.of(Map.of("text", currentMessage)));
            contents.add(currentTurn);
        }

        // Generation config
        Map<String, Object> generationConfig = new HashMap<>();
        generationConfig.put("temperature", 0.7);
        generationConfig.put("maxOutputTokens", 1024);
        generationConfig.put("topP", 0.95);

        Map<String, Object> body = new HashMap<>();
        body.put("contents", contents);
        body.put("generationConfig", generationConfig);

        return body;
    }

    private String parseGeminiResponse(String responseBody) throws Exception {
        JsonNode root = objectMapper.readTree(responseBody);
        JsonNode candidates = root.path("candidates");
        if (candidates.isArray() && candidates.size() > 0) {
            JsonNode parts = candidates.get(0).path("content").path("parts");
            if (parts.isArray() && parts.size() > 0) {
                return parts.get(0).path("text").asText();
            }
        }
        throw new RuntimeException("Không parse được response từ Gemini API");
    }
}
