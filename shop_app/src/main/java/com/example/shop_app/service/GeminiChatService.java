package com.example.shop_app.service;

import com.example.shop_app.dto.chatbot.ChatRequest;
import com.example.shop_app.dto.chatbot.ChatResponse;
import com.example.shop_app.dto.chatbot.ProductSuggestionDto;
import com.example.shop_app.entity.ChatLog;
import com.example.shop_app.entity.ChatSession;
import com.example.shop_app.entity.Product;
import com.example.shop_app.entity.ProductReview;
import com.example.shop_app.repository.ChatLogRepository;
import com.example.shop_app.repository.ChatSessionRepository;
import com.example.shop_app.repository.ProductRepository;
import com.example.shop_app.repository.ReviewRepository;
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
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class GeminiChatService {

    private final ChatSessionRepository sessionRepository;
    private final ChatLogRepository chatLogRepository;
    private final ProductRepository productRepository;
    private final ReviewRepository reviewRepository;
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
            
            🔎 **GỢI Ý SẢN PHẨM THỰC TẾ (AI STYLIST & VISUAL SEARCH):**
            - Khi khách hỏi tìm sản phẩm, gợi ý phối đồ (outfit), hoặc gửi ảnh trang phục để tìm mẫu tương tự, ở DÒNG CUỐI CÙNG của câu trả lời hãy thêm đúng định dạng:
              `SEARCH_KEYWORDS: từ khóa 1, từ khóa 2`
              (từ khóa tiếng Anh hoặc tiếng Việt ngắn gọn loại sản phẩm/màu sắc phù hợp với catalog áo thun, sơ mi, polo, quần, shirt, tshirt, jeans, trousers, jacket...).
            - Nếu câu hỏi chỉ là chào hỏi hoặc hỏi địa chỉ/chính sách thì KHÔNG cần dòng `SEARCH_KEYWORDS:`.
            """;

    /**
     * Xử lý tin nhắn chat từ user (hỗ trợ cả ảnh Visual Search), gọi Gemini API và lưu log.
     */
    public ChatResponse chat(ChatRequest request) {
        // 1. Tìm hoặc tạo session
        ChatSession session = getOrCreateSession(request);

        boolean hasImage = request.getImageBase64() != null && !request.getImageBase64().isBlank();
        String userText = (request.getMessage() != null && !request.getMessage().isBlank())
                ? request.getMessage()
                : (hasImage ? "Hãy phân tích trang phục trong ảnh này và gợi ý các sản phẩm tương tự trong cửa hàng." : "");

        // 2. Lưu tin nhắn của user
        saveChatLog(session, "user", hasImage ? "[Đã gửi ảnh] " + userText : userText);

        // 3. Lấy lịch sử conversation (tối đa 10 tin gần nhất để tránh vượt token limit)
        List<ChatLog> history = chatLogRepository.findBySession_SessionIdOrderByCreatedAtAsc(session.getSessionId());
        int historyStart = Math.max(0, history.size() - 10);
        List<ChatLog> recentHistory = history.subList(historyStart, history.size());

        try {
            // 4. Build request body cho Gemini API (kèm ảnh nếu có)
            Map<String, Object> requestBody = buildGeminiRequest(
                    recentHistory,
                    userText,
                    request.getImageBase64(),
                    request.getImageMimeType()
            );

            // 5. Gọi Gemini API
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            HttpEntity<Map<String, Object>> httpEntity = new HttpEntity<>(requestBody, headers);

            String url = geminiApiUrl + "?key=" + geminiApiKey;
            ResponseEntity<String> response = restTemplate.postForEntity(url, httpEntity, String.class);

            // 6. Parse response & tách SEARCH_KEYWORDS nếu có
            String rawReply = parseGeminiResponse(response.getBody());
            List<ProductSuggestionDto> suggestedProducts = extractAndSearchProducts(rawReply);
            String aiReply = stripSearchKeywordsLine(rawReply);

            // 7. Lưu phản hồi của AI
            saveChatLog(session, "ai", aiReply);

            return ChatResponse.builder()
                    .reply(aiReply)
                    .sessionId(session.getSessionId())
                    .error(false)
                    .products(suggestedProducts)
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
     * Dùng Gemini AI tóm tắt ngắn gọn ưu/nhược điểm từ các đánh giá của một sản phẩm.
     */
    public String summarizeReviews(Integer productId) {
        List<ProductReview> reviews = reviewRepository.findByProductIdOrderByCreatedAtDesc(productId);
        if (reviews == null || reviews.isEmpty()) {
            return "Sản phẩm này chưa có đánh giá nào để tóm tắt.";
        }

        StringBuilder reviewText = new StringBuilder();
        int limit = Math.min(reviews.size(), 30);
        for (int i = 0; i < limit; i++) {
            ProductReview r = reviews.get(i);
            reviewText.append("- (").append(r.getRating()).append("/5 sao): ")
                    .append(r.getComment() == null ? "" : r.getComment().trim())
                    .append("\n");
        }

        String prompt = "Hãy tóm tắt ngắn gọn (3-4 gạch đầu dòng bằng tiếng Việt, súc tích, khách quan) "
                + "các đánh giá của khách hàng dưới đây về sản phẩm thời trang nam. "
                + "Nêu rõ điểm mạnh, điểm cần lưu ý (nếu có) và cảm nhận chung:\n\n"
                + reviewText;

        try {
            Map<String, Object> requestBody = new HashMap<>();
            requestBody.put("contents", List.of(Map.of(
                    "role", "user",
                    "parts", List.of(Map.of("text", prompt))
            )));
            requestBody.put("generationConfig", Map.of(
                    "temperature", 0.4,
                    "maxOutputTokens", 512
            ));

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            HttpEntity<Map<String, Object>> httpEntity = new HttpEntity<>(requestBody, headers);

            String url = geminiApiUrl + "?key=" + geminiApiKey;
            ResponseEntity<String> response = restTemplate.postForEntity(url, httpEntity, String.class);
            return parseGeminiResponse(response.getBody());
        } catch (Exception e) {
            log.error("Lỗi khi tóm tắt đánh giá sản phẩm {}: {}", productId, e.getMessage(), e);
            throw new RuntimeException("Không thể tóm tắt đánh giá lúc này. Vui lòng thử lại sau.");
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
     * Hỗ trợ đính kèm ảnh (inline_data) cho Visual Search.
     */
    private Map<String, Object> buildGeminiRequest(
            List<ChatLog> history,
            String currentMessage,
            String imageBase64,
            String imageMimeType) {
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

        boolean hasImage = imageBase64 != null && !imageBase64.isBlank();

        // Thêm lịch sử hội thoại (bỏ qua tin cuối cùng nếu có ảnh để gửi lại kèm inline_data)
        int endIdx = hasImage && !history.isEmpty() ? history.size() - 1 : history.size();
        for (int i = 0; i < endIdx; i++) {
            ChatLog logEntry = history.get(i);
            Map<String, Object> turn = new HashMap<>();
            turn.put("role", logEntry.getSender().equals("user") ? "user" : "model");
            turn.put("parts", List.of(Map.of("text", logEntry.getMessage())));
            contents.add(turn);
        }

        // Nếu có ảnh hoặc tin nhắn hiện tại chưa được thêm
        boolean lastIsCurrentMessage = !hasImage && !history.isEmpty() &&
                history.get(history.size() - 1).getSender().equals("user") &&
                history.get(history.size() - 1).getMessage().equals(currentMessage);

        if (!lastIsCurrentMessage || hasImage) {
            List<Map<String, Object>> parts = new ArrayList<>();
            parts.add(Map.of("text", currentMessage));
            if (hasImage) {
                String mime = (imageMimeType != null && !imageMimeType.isBlank()) ? imageMimeType : "image/jpeg";
                parts.add(Map.of("inline_data", Map.of(
                        "mime_type", mime,
                        "data", imageBase64
                )));
            }
            Map<String, Object> currentTurn = new HashMap<>();
            currentTurn.put("role", "user");
            currentTurn.put("parts", parts);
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

    /**
     * Tách dòng SEARCH_KEYWORDS: ... từ phản hồi Gemini và tìm tối đa 4 sản phẩm trong DB.
     */
    private List<ProductSuggestionDto> extractAndSearchProducts(String rawReply) {
        if (rawReply == null || !rawReply.contains("SEARCH_KEYWORDS:")) {
            return Collections.emptyList();
        }
        String[] lines = rawReply.split("\\r?\\n");
        String keywordLine = null;
        for (int i = lines.length - 1; i >= 0; i--) {
            String trimmed = lines[i].trim();
            if (trimmed.toUpperCase().startsWith("SEARCH_KEYWORDS:")) {
                keywordLine = trimmed.substring("SEARCH_KEYWORDS:".length()).trim();
                break;
            }
        }
        if (keywordLine == null || keywordLine.isBlank()) {
            return Collections.emptyList();
        }

        Set<Integer> seenIds = new LinkedHashSet<>();
        List<Product> matched = new ArrayList<>();
        String[] keywords = keywordLine.split(",");
        for (String kw : keywords) {
            String clean = kw.trim();
            if (clean.length() < 2) continue;
            List<Product> found = productRepository.findByNameContainingIgnoreCase(clean);
            if (found.isEmpty()) {
                found = productRepository.findByCategoryNameIgnoreCase(clean);
            }
            for (Product p : found) {
                if (seenIds.add(p.getId())) {
                    matched.add(p);
                    if (matched.size() >= 4) break;
                }
            }
            if (matched.size() >= 4) break;
        }

        return matched.stream()
                .map(p -> ProductSuggestionDto.builder()
                        .id(p.getId())
                        .name(p.getName())
                        .price(p.getPrice() != null ? p.getPrice().doubleValue() : null)
                        .thumbnail(p.getThumbnail())
                        .categoryName(p.getCategory() != null ? p.getCategory().getName() : null)
                        .build())
                .collect(Collectors.toList());
    }

    private String stripSearchKeywordsLine(String rawReply) {
        if (rawReply == null) return "";
        return Arrays.stream(rawReply.split("\\r?\\n"))
                .filter(line -> !line.trim().toUpperCase().startsWith("SEARCH_KEYWORDS:"))
                .collect(Collectors.joining("\n"))
                .trim();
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
