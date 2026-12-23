package com.example.shop_app.repository;

import com.example.shop_app.entity.ChatLog;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ChatLogRepository extends JpaRepository<ChatLog, Long> {

    List<ChatLog> findBySession_SessionIdOrderByCreatedAtAsc(String sessionId);

    long countBySession_SessionId(String sessionId);
}
