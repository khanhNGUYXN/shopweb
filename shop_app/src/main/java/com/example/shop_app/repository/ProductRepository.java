package com.example.shop_app.repository;

import com.example.shop_app.entity.Category;
import com.example.shop_app.entity.Product;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;


@Repository
public interface ProductRepository extends JpaRepository<Product, Integer> {
    // Nếu tìm kiếm sản phẩm theo tên danh mục có phân trang
    Page<Product> findByCategoryNameIgnoreCase(String category, Pageable pageable);

    // Nếu tìm kiếm sản phẩm theo tên chứa từ khóa (có phân trang)
    Page<Product> findByNameContainingIgnoreCase(String name, Pageable pageable);

    // Gợi ý sản phẩm cùng danh mục nhưng khác ID hiện tại
    @Query(value = "SELECT * FROM products WHERE category_id = :categoryId AND id != :productId LIMIT :limit", nativeQuery = true)
    List<Product> findRelatedProducts(@Param("categoryId") Integer categoryId, @Param("productId") Integer productId, @Param("limit") int limit);

    // Các phương thức khác vẫn giữ nguyên
    List<Product> findByCategoryNameIgnoreCase(String category);
    List<Product> findByNameContainingIgnoreCase(String name);
    Optional<Product> findByName(String name);
    Optional<Product> findById(Integer id);
    boolean existsByName(String name);
}


