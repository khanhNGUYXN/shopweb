package com.example.shop_app.repository;

import com.example.shop_app.entity.Product;
import com.example.shop_app.entity.ProductViewLog;
import com.example.shop_app.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ProductViewLogRepository extends JpaRepository<ProductViewLog, Integer> {
    Optional<ProductViewLog> findByUserAndProduct(User user, Product product);
    List<ProductViewLog> findByUserOrderByLastViewedAtDesc(User user);
}
