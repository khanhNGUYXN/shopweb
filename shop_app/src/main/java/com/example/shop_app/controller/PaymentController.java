package com.example.shop_app.controller;

import com.example.shop_app.dto.payment.CreateQrRequestDto;
import com.example.shop_app.dto.payment.PaymentStatusResponseDto;
import com.example.shop_app.dto.payment.QrPaymentResponseDto;
import com.example.shop_app.exceptions.ResourceNotFoundException;
import com.example.shop_app.response.ApiResponse;
import com.example.shop_app.service.PaymentService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/payments")
public class PaymentController {

    private final PaymentService paymentService;

    public PaymentController(PaymentService paymentService) {
        this.paymentService = paymentService;
    }

    /**
     * Tạo mã thanh toán VietQR động cho đơn hàng
     */
    @PostMapping("/create_qr")
    public ResponseEntity<ApiResponse<QrPaymentResponseDto>> createQrPayment(
            @RequestBody CreateQrRequestDto request) {
        try {
            if (request == null || request.getOrderId() == null) {
                return ResponseEntity.badRequest()
                        .body(new ApiResponse<>("Thiếu mã đơn hàng", null));
            }

            QrPaymentResponseDto qrDto = paymentService.createQrPayment(request.getOrderId());
            return ResponseEntity.ok(new ApiResponse<>("Tạo mã QR thanh toán thành công", qrDto));
        } catch (ResourceNotFoundException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(new ApiResponse<>(e.getMessage(), null));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new ApiResponse<>("Lỗi khi tạo mã QR: " + e.getMessage(), null));
        }
    }

    /**
     * Kiểm tra trạng thái thanh toán của đơn hàng (dùng cho polling từ client)
     */
    @GetMapping("/check_status/{orderId}")
    public ResponseEntity<ApiResponse<PaymentStatusResponseDto>> checkStatus(
            @PathVariable Integer orderId) {
        try {
            PaymentStatusResponseDto statusDto = paymentService.checkPaymentStatus(orderId);
            return ResponseEntity.ok(new ApiResponse<>("Lấy trạng thái thanh toán thành công", statusDto));
        } catch (ResourceNotFoundException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(new ApiResponse<>(e.getMessage(), null));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new ApiResponse<>("Lỗi khi kiểm tra trạng thái: " + e.getMessage(), null));
        }
    }

    /**
     * Mô phỏng xác nhận thanh toán thành công (dành cho môi trường Test / Sandbox / Demo đồ án)
     */
    @PostMapping("/simulate_success/{orderId}")
    public ResponseEntity<ApiResponse<PaymentStatusResponseDto>> simulateSuccess(
            @PathVariable Integer orderId) {
        try {
            PaymentStatusResponseDto result = paymentService.simulatePaymentSuccess(orderId);
            return ResponseEntity.ok(new ApiResponse<>("Xác nhận thanh toán thành công", result));
        } catch (ResourceNotFoundException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(new ApiResponse<>(e.getMessage(), null));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(new ApiResponse<>("Lỗi khi xác nhận thanh toán: " + e.getMessage(), null));
        }
    }

    /**
     * Endpoint webhook / callback mô phỏng từ cổng thanh toán
     */
    @PostMapping("/callback")
    public ResponseEntity<ApiResponse<PaymentStatusResponseDto>> paymentCallback(
            @RequestParam Integer orderId) {
        try {
            PaymentStatusResponseDto result = paymentService.simulatePaymentSuccess(orderId);
            return ResponseEntity.ok(new ApiResponse<>("Callback xử lý thành công", result));
        } catch (Exception e) {
            return ResponseEntity.badRequest()
                    .body(new ApiResponse<>("Callback thất bại: " + e.getMessage(), null));
        }
    }
}
