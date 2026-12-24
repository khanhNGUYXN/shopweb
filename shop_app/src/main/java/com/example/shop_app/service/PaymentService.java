package com.example.shop_app.service;

import com.example.shop_app.dto.payment.PaymentStatusResponseDto;
import com.example.shop_app.dto.payment.QrPaymentResponseDto;
import com.example.shop_app.entity.Order;
import com.example.shop_app.entity.OrderDetail;
import com.example.shop_app.entity.Product;
import com.example.shop_app.enums.OrderStatus;
import com.example.shop_app.exceptions.ResourceNotFoundException;
import com.example.shop_app.repository.OrderDetailRepository;
import com.example.shop_app.repository.OrderRepository;
import com.example.shop_app.repository.ProductRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.List;

@Service
public class PaymentService {

    private final OrderRepository orderRepository;
    private final OrderDetailRepository orderDetailRepository;
    private final ProductRepository productRepository;

    @Value("${payment.vietqr.bank-id:MB}")
    private String bankId;

    @Value("${payment.vietqr.account-no:0386868688}")
    private String accountNo;

    @Value("${payment.vietqr.account-name:KENTA MENSWEAR}")
    private String accountName;

    @Value("${payment.vietqr.template:compact2}")
    private String template;

    public PaymentService(OrderRepository orderRepository,
                          OrderDetailRepository orderDetailRepository,
                          ProductRepository productRepository) {
        this.orderRepository = orderRepository;
        this.orderDetailRepository = orderDetailRepository;
        this.productRepository = productRepository;
    }

    /**
     * Tạo mã VietQR động dựa trên số tiền và mã đơn hàng
     */
    @Transactional
    // Tạo mã VietQR động và lưu giao dịch thanh toán chờ xử lý
    public QrPaymentResponseDto createQrPayment(Integer orderId) {
        if (orderId == null) {
            throw new IllegalArgumentException("Mã đơn hàng không được để trống");
        }

        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn hàng với ID: " + orderId));

        BigDecimal total = order.getTotalMoney() != null ? order.getTotalMoney() : BigDecimal.ZERO;
        long amount = total.longValue();
        String description = "KENTA" + orderId;
        String transactionId = "TXN_" + System.currentTimeMillis() + "_" + orderId;

        // Sinh link ảnh VietQR Quick Link chuẩn quốc gia
        String encodedDesc = URLEncoder.encode(description, StandardCharsets.UTF_8);
        String encodedName = URLEncoder.encode(accountName, StandardCharsets.UTF_8);
        String qrUrl = String.format(
                "https://img.vietqr.io/image/%s-%s-%s.png?amount=%d&addInfo=%s&accountName=%s",
                bankId, accountNo, template, amount, encodedDesc, encodedName
        );

        // Cập nhật phương thức thanh toán
        order.setPaymentMethod("QR_SANDBOX");
        if (order.getPaymentStatus() == null || order.getPaymentStatus().isEmpty()) {
            order.setPaymentStatus("PENDING");
        }
        orderRepository.save(order);

        return new QrPaymentResponseDto(
                orderId,
                total,
                qrUrl,
                bankId,
                accountNo,
                accountName,
                description,
                order.getPaymentStatus(),
                transactionId,
                600L // 10 phút đếm ngược
        );
    }

    /**
     * Kiểm tra trạng thái thanh toán của đơn hàng (hỗ trợ Polling từ Frontend)
     */
    @Transactional(readOnly = true)
    // Kiểm tra trạng thái thanh toán hiện tại của đơn hàng
    public PaymentStatusResponseDto checkPaymentStatus(Integer orderId) {
        if (orderId == null) {
            throw new IllegalArgumentException("Mã đơn hàng không được để trống");
        }

        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn hàng với ID: " + orderId));

        boolean isPaid = "PAID".equalsIgnoreCase(order.getPaymentStatus());
        String msg = isPaid ? "Đơn hàng đã được thanh toán thành công!" : "Đang chờ thanh toán...";

        return new PaymentStatusResponseDto(
                orderId,
                order.getPaymentStatus(),
                order.getStatus(),
                isPaid,
                msg
        );
    }

    /**
     * Mô phỏng xác nhận thanh toán thành công (Sandbox webhook / callback)
     * Cập nhật trạng thái đơn hàng sang PAID và trừ tồn kho
     */
    @Transactional
    // Mô phỏng xác nhận thanh toán thành công và cập nhật trạng thái đơn hàng
    public PaymentStatusResponseDto simulatePaymentSuccess(Integer orderId) {
        if (orderId == null) {
            throw new IllegalArgumentException("Mã đơn hàng không được để trống");
        }

        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn hàng với ID: " + orderId));

        if ("PAID".equalsIgnoreCase(order.getPaymentStatus())) {
            return new PaymentStatusResponseDto(
                    orderId,
                    "PAID",
                    order.getStatus(),
                    true,
                    "Đơn hàng này đã được thanh toán trước đó."
            );
        }

        // Cập nhật trạng thái thanh toán và đơn hàng sang trạng thái sẵn sàng xử lý
        order.setPaymentStatus("PAID");
        if (order.getStatus() == null || order.getStatus() == OrderStatus.PENDING.getValue()) {
            order.setStatus(OrderStatus.PICKED_UP.getValue()); // Chuyển sang Shipper nhận hàng / sẵn sàng xử lý
        }

        // Trừ số lượng tồn kho của các sản phẩm trong đơn hàng
        List<OrderDetail> details = orderDetailRepository.findByOrder(order);
        if (details != null && !details.isEmpty()) {
            for (OrderDetail detail : details) {
                if (detail.getProduct() != null && detail.getProduct().getId() != null) {
                    Integer pId = detail.getProduct().getId();
                    Product p = productRepository.findById(pId).orElse(null);
                    if (p != null && p.getStockQuantity() != null) {
                        int remaining = Math.max(0, p.getStockQuantity() - detail.getNumberOfProducts());
                        p.setStockQuantity(remaining);
                        productRepository.save(p);
                    }
                }
            }
        }

        orderRepository.save(order);

        return new PaymentStatusResponseDto(
                orderId,
                "PAID",
                order.getStatus(),
                true,
                "Thanh toán thành công qua QR Sandbox! Đơn hàng đã sẵn sàng giao."
        );
    }
}
