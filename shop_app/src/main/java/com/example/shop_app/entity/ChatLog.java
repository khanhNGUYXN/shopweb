package com.example.shop_app.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

/**
 * Entity lưu từng tin nhắn trong phiên chat.
 * sender = "user" | "ai"
 */
@Entity
@Table(name = "chat_logs")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class ChatLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "session_id", referencedColumnName = "session_id", nullable = false)
    private ChatSession session;

    /** "user" hoặc "ai" */
    @Column(name = "sender", nullable = false, length = 10)
    private String sender;

    /** Nội dung tin nhắn */
    @Lob
    @Column(name = "message", nullable = false, columnDefinition = "TEXT")
    private String message;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @PrePersist
    public void prePersist() {
        if (createdAt == null) createdAt = LocalDateTime.now();
    }
}
