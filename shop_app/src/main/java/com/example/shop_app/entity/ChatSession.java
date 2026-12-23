package com.example.shop_app.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/**
 * Entity lưu phiên chat của user (gắn theo login session).
 * Mỗi lần user login → tạo ChatSession mới.
 * Khi logout hoặc hết hạn → đóng session (endedAt được set).
 */
@Entity
@Table(name = "chat_sessions")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class ChatSession {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** UUID do frontend tạo và gửi lên, dùng để nhận dạng session */
    @Column(name = "session_id", nullable = false, unique = true, length = 64)
    private String sessionId;

    /** ID của user (null nếu là khách vãng lai) */
    @Column(name = "user_id")
    private Long userId;

    /** Username hiển thị (null nếu là khách vãng lai) */
    @Column(name = "username", length = 100)
    private String username;

    @Column(name = "started_at", nullable = false)
    private LocalDateTime startedAt;

    @Column(name = "ended_at")
    private LocalDateTime endedAt;

    @Column(name = "is_active")
    private boolean active = true;

    @OneToMany(mappedBy = "session", cascade = CascadeType.ALL, fetch = FetchType.LAZY)
    @Builder.Default
    private List<ChatLog> logs = new ArrayList<>();

    @PrePersist
    public void prePersist() {
        if (startedAt == null) startedAt = LocalDateTime.now();
    }
}
