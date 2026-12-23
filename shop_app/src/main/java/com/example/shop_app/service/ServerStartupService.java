package com.example.shop_app.service;

import com.example.shop_app.repository.TokenRepository;
import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ServerStartupService {

    private static final Logger log = LoggerFactory.getLogger(ServerStartupService.class);

    private final TokenRepository tokenRepository;

    public ServerStartupService(TokenRepository tokenRepository) {
        this.tokenRepository = tokenRepository;
    }

    /**
     * Tự động chạy ngay khi server Spring Boot khởi động:
     * Xóa toàn bộ token phiên đăng nhập cũ trong database để vô hiệu hóa tất cả các phiên,
     * buộc logout mọi tài khoản và xóa sạch cache token cũ nhằm tránh xung đột phiên đăng nhập.
     */
    @PostConstruct
    @Transactional
    public void clearAllTokensOnStartup() {
        try {
            long count = tokenRepository.count();
            tokenRepository.deleteAll();
            log.info("==================================================================");
            log.info(">>> [SERVER STARTUP] Đã xóa thành công {} token phiên cũ trong cơ sở dữ liệu.", count);
            log.info(">>> [SERVER STARTUP] Tất cả tài khoản đã được đăng xuất an toàn khỏi hệ thống.");
            log.info("==================================================================");
        } catch (Exception e) {
            log.error(">>> [SERVER STARTUP] Lỗi khi dọn dẹp token phiên cũ: {}", e.getMessage(), e);
        }
    }
}
