package com.example.shop_app.controller;

import com.example.shop_app.dto.review.ReviewRequestDto;
import com.example.shop_app.exceptions.ResourceNotFoundException;
import com.example.shop_app.response.ApiResponse;
import com.example.shop_app.response.ProductReviewSummaryDto;
import com.example.shop_app.response.ReviewResponseDto;
import com.example.shop_app.service.GeminiChatService;
import com.example.shop_app.service.JwtService;
import com.example.shop_app.service.ReviewService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.util.Optional;

@RestController
@RequestMapping("/api/v1/reviews")
public class ReviewController {

    private final ReviewService reviewService;
    private final JwtService jwtService;
    private final GeminiChatService geminiChatService;

    public ReviewController(ReviewService reviewService, JwtService jwtService, GeminiChatService geminiChatService) {
        this.reviewService = reviewService;
        this.jwtService = jwtService;
        this.geminiChatService = geminiChatService;
    }

    // Tạo đánh giá sản phẩm (lấy username từ JWT hoặc SecurityContext)
    @PostMapping
    public ResponseEntity<ApiResponse<ReviewResponseDto>> createReview(
            @RequestBody ReviewRequestDto requestDto,
            HttpServletRequest request) {
        try {
            String username = null;
            String authHeader = request.getHeader("Authorization");
            if (authHeader != null && authHeader.startsWith("Bearer ")) {
                String token = authHeader.substring(7);
                Optional<String> optionalUsername = jwtService.validateToken(token);
                if (optionalUsername.isPresent()) {
                    username = optionalUsername.get();
                }
            }

            if (username == null) {
                Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
                if (authentication != null && authentication.isAuthenticated() && !"anonymousUser".equals(authentication.getPrincipal())) {
                    username = authentication.getName();
                }
            }

            ReviewResponseDto created = reviewService.createReview(requestDto, username);
            return ResponseEntity.status(HttpStatus.CREATED)
                    .body(new ApiResponse<>("Gửi đánh giá thành công", created));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest()
                    .body(new ApiResponse<>(e.getMessage(), null));
        } catch (ResourceNotFoundException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(new ApiResponse<>(e.getMessage(), null));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new ApiResponse<>("Lỗi khi gửi đánh giá: " + e.getMessage(), null));
        }
    }

    // Lấy danh sách và thống kê đánh giá theo sản phẩm
    @GetMapping("/product/{productId}")
    public ResponseEntity<ApiResponse<ProductReviewSummaryDto>> getProductReviews(
            @PathVariable Integer productId) {
        try {
            ProductReviewSummaryDto summary = reviewService.getProductReviews(productId);
            return ResponseEntity.ok(new ApiResponse<>("Lấy danh sách đánh giá thành công", summary));
        } catch (ResourceNotFoundException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(new ApiResponse<>(e.getMessage(), null));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new ApiResponse<>("Lỗi khi tải đánh giá: " + e.getMessage(), null));
        }
    }

    /**
     * GET /api/v1/reviews/product/{productId}/ai-summary
     * Dùng Gemini AI để tóm tắt ưu/nhược điểm từ danh sách đánh giá sản phẩm.
     */
    @GetMapping("/product/{productId}/ai-summary")
    public ResponseEntity<ApiResponse<String>> getAiReviewSummary(
            @PathVariable Integer productId) {
        try {
            String summary = geminiChatService.summarizeReviews(productId);
            return ResponseEntity.ok(new ApiResponse<>("Tóm tắt đánh giá bằng AI thành công", summary));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new ApiResponse<>("Lỗi khi tóm tắt đánh giá: " + e.getMessage(), null));
        }
    }
}
