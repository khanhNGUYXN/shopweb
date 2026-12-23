package com.example.shop_app.service;

import com.example.shop_app.entity.*;
import com.example.shop_app.enums.OrderStatus;
import com.example.shop_app.repository.OrderDetailRepository;
import com.example.shop_app.repository.OrderRepository;
import com.example.shop_app.repository.ProductRepository;
import com.example.shop_app.repository.ProductViewLogRepository;
import com.example.shop_app.response.RecommendationResponseDto;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class RecommendationServiceTest {

    @Mock
    private ProductRepository productRepository;

    @Mock
    private OrderRepository orderRepository;

    @Mock
    private OrderDetailRepository orderDetailRepository;

    @Mock
    private ProductViewLogRepository productViewLogRepository;

    @InjectMocks
    private RecommendationService recommendationService;

    private User user;
    private Category shirtCat;
    private Category pantsCat;
    private Product shirt1;
    private Product shirt2;
    private Product pants1;

    @BeforeEach
    void setUp() {
        user = new User();
        user.setId(1);
        user.setUsername("testuser");

        shirtCat = new Category();
        shirtCat.setId(1);
        shirtCat.setName("Áo sơ mi");

        pantsCat = new Category();
        pantsCat.setId(2);
        pantsCat.setName("Quần tây");

        shirt1 = new Product();
        shirt1.setId(10);
        shirt1.setName("Áo sơ mi trắng");
        shirt1.setPrice(BigDecimal.valueOf(300000));
        shirt1.setCategory(shirtCat);

        shirt2 = new Product();
        shirt2.setId(11);
        shirt2.setName("Áo sơ mi xanh");
        shirt2.setPrice(BigDecimal.valueOf(320000));
        shirt2.setCategory(shirtCat);

        pants1 = new Product();
        pants1.setId(20);
        pants1.setName("Quần tây đen");
        pants1.setPrice(BigDecimal.valueOf(450000));
        pants1.setCategory(pantsCat);
    }

    @Test
    void testGetRecommendations_WithPurchaseHistory() {
        Order order = new Order();
        order.setId(100);
        order.setUser(user);
        order.setStatus(OrderStatus.DELIVERED.getValue());

        OrderDetail detail = new OrderDetail();
        detail.setId(1);
        detail.setOrder(order);
        detail.setProduct(shirt1);
        detail.setNumberOfProducts(2);

        when(productRepository.findAll()).thenReturn(List.of(shirt1, shirt2, pants1));
        when(orderRepository.findByUserOrderByIdDesc(user)).thenReturn(List.of(order));
        when(orderDetailRepository.findByOrder(order)).thenReturn(List.of(detail));
        when(orderDetailRepository.findAll()).thenReturn(List.of(detail));

        RecommendationResponseDto res = recommendationService.getRecommendations(user, null, List.of(), 4);

        assertEquals(RecommendationService.STRATEGY_PURCHASE_HISTORY, res.getStrategy());
        assertFalse(res.getProducts().isEmpty());
        // shirt2 (same category, not yet purchased) should rank before shirt1 (already purchased)
        assertEquals(11, res.getProducts().get(0).getId());
    }

    @Test
    void testGetRecommendations_NoPurchaseHistory_UsesDbViewHistory() {
        ProductViewLog viewLog = new ProductViewLog(user, shirt1, 3, LocalDateTime.now());

        when(productRepository.findAll()).thenReturn(List.of(shirt1, shirt2, pants1));
        when(orderRepository.findByUserOrderByIdDesc(user)).thenReturn(List.of());
        when(productViewLogRepository.findByUserOrderByLastViewedAtDesc(user)).thenReturn(List.of(viewLog));

        RecommendationResponseDto res = recommendationService.getRecommendations(user, null, List.of(), 4);

        assertEquals(RecommendationService.STRATEGY_VIEW_HISTORY, res.getStrategy());
        assertEquals(11, res.getProducts().get(0).getId());
    }

    @Test
    void testGetRecommendations_GuestWithClientViewedIds_UsesViewHistory() {
        when(productRepository.findAll()).thenReturn(List.of(shirt1, shirt2, pants1));

        RecommendationResponseDto res = recommendationService.getRecommendations(null, null, List.of(10), 4);

        assertEquals(RecommendationService.STRATEGY_VIEW_HISTORY, res.getStrategy());
        assertEquals(11, res.getProducts().get(0).getId());
    }

    @Test
    void testGetRecommendations_NoPurchaseNoView_UsesCurrentProduct() {
        when(productRepository.findAll()).thenReturn(List.of(shirt1, shirt2, pants1));

        RecommendationResponseDto res = recommendationService.getRecommendations(null, 10, List.of(10), 4);

        assertEquals(RecommendationService.STRATEGY_CURRENT_PRODUCT, res.getStrategy());
        assertEquals(2, res.getProducts().size());
        assertEquals(11, res.getProducts().get(0).getId());
        assertTrue(res.getProducts().stream().noneMatch(p -> p.getId().equals(10)));
    }

    @Test
    void testGetRecommendations_NoSignals_UsesPopular() {
        Order order = new Order();
        order.setId(200);
        order.setStatus(OrderStatus.DELIVERED.getValue());

        OrderDetail detail = new OrderDetail();
        detail.setOrder(order);
        detail.setProduct(pants1);
        detail.setNumberOfProducts(5);

        when(productRepository.findAll()).thenReturn(List.of(shirt1, shirt2, pants1));
        when(orderDetailRepository.findAll()).thenReturn(List.of(detail));

        RecommendationResponseDto res = recommendationService.getRecommendations(null, null, List.of(), 4);

        assertEquals(RecommendationService.STRATEGY_POPULAR, res.getStrategy());
        assertEquals(20, res.getProducts().get(0).getId());
    }

    @Test
    void testRecordProductView_IncrementsCount() {
        ProductViewLog existing = new ProductViewLog(user, shirt1, 2, LocalDateTime.now().minusDays(1));
        when(productRepository.findById(10)).thenReturn(Optional.of(shirt1));
        when(productViewLogRepository.findByUserAndProduct(user, shirt1)).thenReturn(Optional.of(existing));

        recommendationService.recordProductView(user, 10);

        assertEquals(3, existing.getViewCount());
        verify(productViewLogRepository, times(1)).save(existing);
    }
}
