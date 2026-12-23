package com.example.shop_app.controller;

import com.example.shop_app.entity.User;
import com.example.shop_app.repository.UserRepository;
import com.example.shop_app.response.ApiResponse;
import com.example.shop_app.response.RecommendationResponseDto;
import com.example.shop_app.service.RecommendationService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import java.util.Objects;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/v1/recommendations")
public class RecommendationController {

    @Autowired
    private RecommendationService recommendationService;

    @Autowired
    private UserRepository userRepository;

    /**
     * Ghi nhận lượt xem sản phẩm (nếu đã đăng nhập sẽ lưu vào DB).
     */
    @PostMapping("/view/{productId}")
    public ResponseEntity<ApiResponse<String>> recordProductView(
            @PathVariable Integer productId,
            Authentication authentication
    ) {
        User user = resolveUser(authentication);
        if (user != null) {
            recommendationService.recordProductView(user, productId);
        }
        return ResponseEntity.ok(new ApiResponse<>("View recorded", "OK"));
    }

    /**
     * Lấy danh sách sản phẩm gợi ý:
     * - Tài khoản có lịch sử mua hàng -> dựa vào lịch sử mua hàng
     * - Tài khoản chưa có lịch sử mua hàng (hoặc khách) -> dựa vào lịch sử xem
     * - Nếu chưa có lịch sử xem -> dựa vào sản phẩm đang xem (currentProductId) hoặc sản phẩm nổi bật
     */
    @GetMapping
    public ResponseEntity<ApiResponse<RecommendationResponseDto>> getRecommendations(
            @RequestParam(required = false) Integer currentProductId,
            @RequestParam(required = false) String viewedIds,
            @RequestParam(defaultValue = "8") int limit,
            Authentication authentication
    ) {
        User user = resolveUser(authentication);
        List<Integer> parsedViewedIds = parseViewedIds(viewedIds);

        RecommendationResponseDto result = recommendationService.getRecommendations(
                user, currentProductId, parsedViewedIds, limit
        );
        return ResponseEntity.ok(new ApiResponse<>("Recommendations retrieved successfully", result));
    }

    private User resolveUser(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated()) {
            return null;
        }
        String username = authentication.getName();
        if (username == null || "anonymousUser".equals(username)) {
            return null;
        }
        return userRepository.findByUsername(username).orElse(null);
    }

    private List<Integer> parseViewedIds(String viewedIds) {
        if (viewedIds == null || viewedIds.isBlank()) {
            return Collections.emptyList();
        }
        return Arrays.stream(viewedIds.split(","))
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .map(s -> {
                    try {
                        return Integer.parseInt(s);
                    } catch (NumberFormatException e) {
                        return null;
                    }
                })
                .filter(Objects::nonNull)
                .collect(Collectors.toList());
    }
}
