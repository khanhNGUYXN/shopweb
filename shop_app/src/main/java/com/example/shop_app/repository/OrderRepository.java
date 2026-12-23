package com.example.shop_app.repository;

import com.example.shop_app.entity.Order;
import com.example.shop_app.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface OrderRepository extends JpaRepository<Order, Integer> {
    List<Order> findByUser(User user);
    List<Order> findByUserOrderByIdDesc(User user);
    List<Order> findByBranchIdOrderByIdDesc(Integer branchId);
    List<Order> findAllByOrderByIdDesc();
}
