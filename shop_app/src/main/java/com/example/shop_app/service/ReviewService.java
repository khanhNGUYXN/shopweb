package com.example.shop_app.service;

import com.example.shop_app.dto.review.ReviewRequestDto;
import com.example.shop_app.entity.Product;
import com.example.shop_app.entity.ProductReview;
import com.example.shop_app.entity.User;
import com.example.shop_app.exceptions.ResourceNotFoundException;
import com.example.shop_app.repository.ProductRepository;
import com.example.shop_app.repository.ReviewRepository;
import com.example.shop_app.repository.UserRepository;
import com.example.shop_app.response.ProductReviewSummaryDto;
import com.example.shop_app.response.ReviewResponseDto;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Collections;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class ReviewService {

    private final ReviewRepository reviewRepository;
    private final ProductRepository productRepository;
    private final UserRepository userRepository;

    public ReviewService(ReviewRepository reviewRepository,
                         ProductRepository productRepository,
                         UserRepository userRepository) {
        this.reviewRepository = reviewRepository;
        this.productRepository = productRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    // Tạo đánh giá mới cho sản phẩm từ người dùng
    public ReviewResponseDto createReview(ReviewRequestDto requestDto, String username) {
        if (requestDto == null || requestDto.getProductId() == null) {
            throw new IllegalArgumentException("Mã sản phẩm không được để trống");
        }

        Product product = productRepository.findById(requestDto.getProductId())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy sản phẩm với ID: " + requestDto.getProductId()));

        if (requestDto.getRating() == null || requestDto.getRating() < 1 || requestDto.getRating() > 5) {
            throw new IllegalArgumentException("Số sao đánh giá phải từ 1 đến 5");
        }

        User currentUser = null;
        if (username != null && !username.trim().isEmpty()) {
            currentUser = userRepository.findByUsername(username).orElse(null);
        }

        boolean isAnonymous = Boolean.TRUE.equals(requestDto.getIsAnonymous());
        String displayName = requestDto.getUserName() != null ? requestDto.getUserName().trim() : "";

        if (currentUser != null) {
            if (isAnonymous) {
                if (displayName.isEmpty()) {
                    displayName = "Người dùng ẩn danh";
                }
            } else {
                if (displayName.isEmpty()) {
                    displayName = (currentUser.getFull_name() != null && !currentUser.getFull_name().trim().isEmpty())
                            ? currentUser.getFull_name()
                            : currentUser.getUsername();
                }
            }
        } else {
            // Khách chưa đăng nhập bắt buộc phải để lại tên
            if (displayName.isEmpty()) {
                throw new IllegalArgumentException("Vui lòng đăng nhập hoặc để lại tên khi đánh giá!");
            }
            isAnonymous = true;
        }

        ProductReview review = new ProductReview();
        review.setProduct(product);
        review.setUser(isAnonymous ? null : currentUser);
        review.setUserName(displayName);
        review.setRating(requestDto.getRating());
        review.setComment(requestDto.getComment() != null ? requestDto.getComment().trim() : "");
        review.setCreatedAt(LocalDateTime.now());

        ProductReview saved = reviewRepository.save(review);

        return mapToDto(saved);
    }

    @Transactional(readOnly = true)
    // Lấy danh sách đánh giá và điểm trung bình của sản phẩm
    public ProductReviewSummaryDto getProductReviews(Integer productId) {
        if (productId == null) {
            throw new IllegalArgumentException("Mã sản phẩm không được để trống");
        }

        if (!productRepository.existsById(productId)) {
            throw new ResourceNotFoundException("Không tìm thấy sản phẩm với ID: " + productId);
        }

        List<ProductReview> reviews = reviewRepository.findByProductIdOrderByCreatedAtDesc(productId);
        if (reviews.isEmpty()) {
            return new ProductReviewSummaryDto(productId, 0.0, 0L, Collections.emptyList());
        }

        double averageRating = reviews.stream()
                .mapToInt(ProductReview::getRating)
                .average()
                .orElse(0.0);

        double roundedAverage = Math.round(averageRating * 10.0) / 10.0;

        List<ReviewResponseDto> reviewDtos = reviews.stream()
                .map(this::mapToDto)
                .collect(Collectors.toList());

        return new ProductReviewSummaryDto(productId, roundedAverage, (long) reviews.size(), reviewDtos);
    }

    private ReviewResponseDto mapToDto(ProductReview review) {
        Integer userId = review.getUser() != null ? review.getUser().getId() : null;
        boolean isAnon = (review.getUser() == null);
        return new ReviewResponseDto(
                review.getId(),
                review.getProduct() != null ? review.getProduct().getId() : null,
                userId,
                review.getUserName(),
                review.getRating(),
                review.getComment(),
                review.getCreatedAt(),
                isAnon
        );
    }
}
