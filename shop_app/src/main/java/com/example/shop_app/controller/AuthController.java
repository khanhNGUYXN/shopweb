package com.example.shop_app.controller;

import com.example.shop_app.dto.auth.IntrospectRequest;
import com.example.shop_app.dto.auth.LoginRequest;
import com.example.shop_app.dto.auth.RefreshTokenRequestDto;
import com.example.shop_app.entity.User;
import com.example.shop_app.enums.ErrorCode;
import com.example.shop_app.exceptions.AppException;
import com.example.shop_app.repository.UserRepository;
import com.example.shop_app.response.ApiResponse;
import com.example.shop_app.response.AuthenticationResponse;
import com.example.shop_app.service.AuthService;
import com.example.shop_app.service.ForgotPasswordService;
import com.example.shop_app.service.JwtService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/auth")
public class AuthController {
    private final AuthService authService;
    private final JwtService jwtService;
    private final UserRepository userRepository;
    private final ForgotPasswordService forgotPasswordService;
    public AuthController(AuthService authService, JwtService jwtService, UserRepository userRepository, ForgotPasswordService forgotPasswordService) {
        this.authService = authService;
        this.jwtService = jwtService;
        this.userRepository = userRepository;
        this.forgotPasswordService = forgotPasswordService;
    }

    // Đăng nhập: xác thực username/password và trả về Access Token + Refresh Token
    @PostMapping("/login")
    public ResponseEntity<ApiResponse<AuthenticationResponse>> login(@RequestBody LoginRequest request) {
        AuthenticationResponse response = authService.login(request.getUsername(), request.getPassword());
        return ResponseEntity.ok(new ApiResponse<>("Đăng nhập thành công", response));
    }

    // Đăng xuất: cắt tiền tố Bearer và thu hồi toàn bộ token của user
    @PostMapping("/logout")
    public ResponseEntity<ApiResponse<String>> logout(@RequestHeader("Authorization") String token) {
        String jwtToken = token.startsWith("Bearer ") ? token.substring(7) : token;

        authService.logout(jwtToken);
        return ResponseEntity.ok(new ApiResponse<>("Đăng xuất thành công", "Success"));
    }

    // Kiểm tra token còn hợp lệ không và trích xuất username, roles
    @PostMapping("/introspect")
    public ResponseEntity<java.util.Map<String, Object>> introspect(@RequestBody IntrospectRequest request) {
        if (request == null || request.getToken() == null || request.getToken().trim().isEmpty()) {
            return ResponseEntity.ok(java.util.Map.of("valid", false));
        }

        boolean valid = authService.introspect(request.getToken());
        if (!valid) {
            return ResponseEntity.ok(java.util.Map.of("valid", false));
        }

        try {
            String username = jwtService.extractUsername(request.getToken());
            java.util.List<String> roles = jwtService.extractRoles(request.getToken());
            return ResponseEntity.ok(java.util.Map.of(
                    "valid", true,
                    "username", username != null ? username : "",
                    "roles", roles != null ? roles : java.util.List.of()
            ));
        } catch (Exception e) {
            return ResponseEntity.ok(java.util.Map.of("valid", true));
        }
    }

    // Xóa toàn bộ phiên đăng nhập trong hệ thống
    @PostMapping("/clear-sessions")
    public ResponseEntity<ApiResponse<String>> clearAllSessions() {
        authService.clearAllTokens();
        return ResponseEntity.ok(new ApiResponse<>("Đã xóa toàn bộ phiên đăng nhập của hệ thống", "SUCCESS"));
    }

    /**
     * Endpoint refresh token:
     * - Nếu access token hợp lệ (chưa hết hạn) thì trả luôn access token hiện có.
     * - Nếu access token hết hạn, kiểm tra refresh token:
     *     + Nếu refresh token hợp lệ: gọi service refreshToken() để tạo access token mới.
     *     + Nếu refresh token cũng không hợp lệ: trả về thông báo token hết hạn và yêu cầu đăng nhập lại.
     */
    @PostMapping("/refresh-token")
    public ResponseEntity<?> refreshToken(@RequestBody RefreshTokenRequestDto request) {
        String accessToken = request.getAccessToken();
        String refreshToken = request.getRefreshToken();

        // Kiểm tra access token
        if (authService.introspect(accessToken)) {
            // Access token vẫn còn hạn
            return ResponseEntity.ok(new AuthenticationResponse(accessToken, refreshToken, true));
        } else {
            // Access token hết hạn, kiểm tra refresh token
            if (authService.introspect(refreshToken)) {
                try {
                    // Vì bạn lưu jwtId chứ không lưu toàn token,
                    // nên bên trong service refreshToken sẽ trích xuất jwtId từ refreshToken và kiểm tra DB.
                    AuthenticationResponse response = authService.refreshToken(refreshToken);
                    return ResponseEntity.ok(response);
                } catch (AppException ex) {
                    // Xử lý trường hợp refresh token không hợp lệ (ví dụ: đã bị revoke/expired trong DB)
                    return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                            .body("Refresh token không hợp lệ hoặc đã bị thu hồi.");
                }
            } else {
                // Cả access token và refresh token đều không hợp lệ
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                        .body("Token hết hạn. Vui lòng đăng nhập lại.");
            }
        }
    }

    /**
     * Endpoint nhận yêu cầu "quên mật khẩu".
     * Nếu email tồn tại, hệ thống sẽ gửi email reset mật khẩu.
     */
    @PostMapping("/forgot-password")
    public String forgotPassword(@RequestParam("email") String email) {
        boolean sent = forgotPasswordService.processForgotPassword(email);
        if (sent) {
            return "Đã gửi email xác nhận.";
        } else {
            return "Gửi email không thành công. Vui lòng kiểm tra lại địa chỉ email.";
        }
    }

    /**
     * Endpoint đặt lại mật khẩu dựa trên token được gửi qua email.
     */
    @PostMapping("/reset-password")
    public String resetPassword(@RequestParam("token") String token,
                                @RequestParam("newPassword") String newPassword) {
        boolean result = forgotPasswordService.resetPassword(token, newPassword);
        return result ? "Đặt lại mật khẩu thành công." : "Token không hợp lệ hoặc đã hết hạn.";
    }
}
