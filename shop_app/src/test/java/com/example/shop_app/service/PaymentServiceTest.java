package com.example.shop_app.service;

import com.example.shop_app.dto.payment.PaymentStatusResponseDto;
import com.example.shop_app.dto.payment.QrPaymentResponseDto;
import com.example.shop_app.entity.Order;
import com.example.shop_app.entity.OrderDetail;
import com.example.shop_app.entity.Product;
import com.example.shop_app.repository.OrderDetailRepository;
import com.example.shop_app.repository.OrderRepository;
import com.example.shop_app.repository.ProductRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import java.math.BigDecimal;
import java.util.Collections;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class PaymentServiceTest {

    @Mock
    private OrderRepository orderRepository;

    @Mock
    private OrderDetailRepository orderDetailRepository;

    @Mock
    private ProductRepository productRepository;

    @InjectMocks
    private PaymentService paymentService;

    private Order sampleOrder;

    @BeforeEach
    void setUp() {
        ReflectionTestUtils.setField(paymentService, "bankId", "MB");
        ReflectionTestUtils.setField(paymentService, "accountNo", "0386868688");
        ReflectionTestUtils.setField(paymentService, "accountName", "KENTA MENSWEAR");
        ReflectionTestUtils.setField(paymentService, "template", "compact2");

        sampleOrder = new Order();
        sampleOrder.setId(1001);
        sampleOrder.setTotalMoney(BigDecimal.valueOf(450000));
        sampleOrder.setPaymentStatus("PENDING");
    }

    @Test
    void testCreateQrPayment_Success() {
        when(orderRepository.findById(1001)).thenReturn(Optional.of(sampleOrder));
        when(orderRepository.save(any(Order.class))).thenAnswer(invocation -> invocation.getArgument(0));

        QrPaymentResponseDto result = paymentService.createQrPayment(1001);

        assertNotNull(result);
        assertEquals(1001, result.getOrderId());
        assertEquals("0386868688", result.getAccountNo());
        assertEquals("KENTA1001", result.getDescription());
        assertTrue(result.getQrUrl().contains("img.vietqr.io"));
        assertTrue(result.getQrUrl().contains("450000"));
        assertEquals("QR_SANDBOX", sampleOrder.getPaymentMethod());
    }

    @Test
    void testCheckPaymentStatus_Pending() {
        when(orderRepository.findById(1001)).thenReturn(Optional.of(sampleOrder));

        PaymentStatusResponseDto result = paymentService.checkPaymentStatus(1001);

        assertNotNull(result);
        assertEquals("PENDING", result.getPaymentStatus());
        assertFalse(result.getIsPaid());
    }

    @Test
    void testSimulatePaymentSuccess_UpdatesStatusAndDeductsStock() {
        Product p = new Product();
        p.setId(501);
        p.setStockQuantity(20);

        OrderDetail detail = new OrderDetail();
        detail.setProduct(p);
        detail.setNumberOfProducts(3);

        when(orderRepository.findById(1001)).thenReturn(Optional.of(sampleOrder));
        when(orderDetailRepository.findByOrder(sampleOrder)).thenReturn(Collections.singletonList(detail));
        when(productRepository.findById(501)).thenReturn(Optional.of(p));
        when(orderRepository.save(any(Order.class))).thenAnswer(invocation -> invocation.getArgument(0));

        PaymentStatusResponseDto result = paymentService.simulatePaymentSuccess(1001);

        assertNotNull(result);
        assertEquals("PAID", result.getPaymentStatus());
        assertTrue(result.getIsPaid());
        assertEquals("PAID", sampleOrder.getPaymentStatus());
        assertEquals(17, p.getStockQuantity());
        verify(productRepository, times(1)).save(p);
        verify(orderRepository, times(1)).save(sampleOrder);
    }
}
