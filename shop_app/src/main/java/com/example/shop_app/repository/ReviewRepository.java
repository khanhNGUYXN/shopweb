package com.example.shop_app.repository;

import com.example.shop_app.entity.ProductReview;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ReviewRepository extends JpaRepository<ProductReview, Integer> {

    List<ProductReview> findByProductIdOrderByCreatedAtDesc(Integer productId);

    List<ProductReview> findByProductId(Integer productId);

    Long countByProductId(Integer productId);

    @Query("SELECT AVG(r.rating) FROM ProductReview r WHERE r.product.id = :productId")
    Double findAverageRatingByProductId(@Param("productId") Integer productId);
}
