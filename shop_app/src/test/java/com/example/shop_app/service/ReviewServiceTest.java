package com.example.shop_app.service;

import com.example.shop_app.dto.review.ReviewRequestDto;
import com.example.shop_app.entity.Product;
import com.example.shop_app.entity.ProductReview;
import com.example.shop_app.entity.User;
import com.example.shop_app.repository.ProductRepository;
import com.example.shop_app.repository.ReviewRepository;
import com.example.shop_app.repository.UserRepository;
import com.example.shop_app.response.ProductReviewSummaryDto;
import com.example.shop_app.response.ReviewResponseDto;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ReviewServiceTest {

    @Mock
    private ReviewRepository reviewRepository;

    @Mock
    private ProductRepository productRepository;

    @Mock
    private UserRepository userRepository;

    @InjectMocks
    private ReviewService reviewService;

    private Product sampleProduct;
    private User sampleUser;

    @BeforeEach
    void setUp() {
        sampleProduct = new Product();
        sampleProduct.setId(6002);
        sampleProduct.setName("Turtle Check Shirt");

        sampleUser = new User();
        sampleUser.setId(1);
        sampleUser.setUsername("testuser");
        sampleUser.setFull_name("Nguyễn Văn A");
    }

    @Test
    void testCreateReview_AsLoggedInUser_Success() {
        ReviewRequestDto request = new ReviewRequestDto(6002, 5, "Áo rất đẹp và thoáng mát", null, false);

        when(productRepository.findById(6002)).thenReturn(Optional.of(sampleProduct));
        when(userRepository.findByUsername("testuser")).thenReturn(Optional.of(sampleUser));
        when(reviewRepository.save(any(ProductReview.class))).thenAnswer(invocation -> {
            ProductReview r = invocation.getArgument(0);
            r.setId(101);
            return r;
        });

        ReviewResponseDto result = reviewService.createReview(request, "testuser");

        assertNotNull(result);
        assertEquals(101, result.getId());
        assertEquals(5, result.getRating());
        assertEquals("Nguyễn Văn A", result.getUserName());
        assertEquals(1, result.getUserId());
        assertFalse(result.getIsAnonymous());
        verify(reviewRepository, times(1)).save(any(ProductReview.class));
    }

    @Test
    void testCreateReview_AsAnonymousGuest_SuccessWithName() {
        ReviewRequestDto request = new ReviewRequestDto(6002, 4, "Chất lượng ổn trong tầm giá", "Khách hàng ẩn danh X", true);

        when(productRepository.findById(6002)).thenReturn(Optional.of(sampleProduct));
        when(reviewRepository.save(any(ProductReview.class))).thenAnswer(invocation -> {
            ProductReview r = invocation.getArgument(0);
            r.setId(102);
            return r;
        });

        ReviewResponseDto result = reviewService.createReview(request, null);

        assertNotNull(result);
        assertEquals(102, result.getId());
        assertEquals(4, result.getRating());
        assertEquals("Khách hàng ẩn danh X", result.getUserName());
        assertNull(result.getUserId());
        assertTrue(result.getIsAnonymous());
    }

    @Test
    void testCreateReview_AsAnonymousGuest_FailsWithoutName() {
        ReviewRequestDto request = new ReviewRequestDto(6002, 5, "Áo đẹp", "  ", true);

        when(productRepository.findById(6002)).thenReturn(Optional.of(sampleProduct));

        IllegalArgumentException exception = assertThrows(IllegalArgumentException.class, () -> {
            reviewService.createReview(request, null);
        });

        assertTrue(exception.getMessage().contains("để lại tên"));
        verify(reviewRepository, never()).save(any(ProductReview.class));
    }

    @Test
    void testCreateReview_InvalidRating_Fails() {
        ReviewRequestDto request = new ReviewRequestDto(6002, 6, "Rating 6 sao", "User", false);

        when(productRepository.findById(6002)).thenReturn(Optional.of(sampleProduct));

        IllegalArgumentException exception = assertThrows(IllegalArgumentException.class, () -> {
            reviewService.createReview(request, null);
        });

        assertTrue(exception.getMessage().contains("từ 1 đến 5"));
        verify(reviewRepository, never()).save(any(ProductReview.class));
    }

    @Test
    void testGetProductReviews_CalculatesAverageCorrectly() {
        when(productRepository.existsById(6002)).thenReturn(true);

        ProductReview r1 = new ProductReview(1, sampleProduct, sampleUser, "Nguyễn Văn A", 5, "Quá ưng ý", LocalDateTime.now());
        ProductReview r2 = new ProductReview(2, sampleProduct, null, "Khách B", 4, "Khá tốt", LocalDateTime.now());

        when(reviewRepository.findByProductIdOrderByCreatedAtDesc(6002)).thenReturn(Arrays.asList(r1, r2));

        ProductReviewSummaryDto summary = reviewService.getProductReviews(6002);

        assertNotNull(summary);
        assertEquals(6002, summary.getProductId());
        assertEquals(2L, summary.getTotalReviews());
        assertEquals(4.5, summary.getAverageRating());
        assertEquals(2, summary.getReviews().size());
    }
}
