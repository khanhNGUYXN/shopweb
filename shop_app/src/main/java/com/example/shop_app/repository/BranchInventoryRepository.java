package com.example.shop_app.repository;

import com.example.shop_app.entity.Branch;
import com.example.shop_app.entity.BranchInventory;
import com.example.shop_app.entity.Product;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface BranchInventoryRepository extends JpaRepository<BranchInventory, Integer> {
    List<BranchInventory> findByBranch(Branch branch);
    List<BranchInventory> findByBranchId(Integer branchId);
    List<BranchInventory> findByProductId(Integer productId);
    Optional<BranchInventory> findByBranchIdAndProductId(Integer branchId, Integer productId);

    @Query("SELECT bi FROM BranchInventory bi WHERE bi.branch.id = :branchId AND bi.product.id IN :productIds")
    List<BranchInventory> findByBranchIdAndProductIds(@Param("branchId") Integer branchId, @Param("productIds") List<Integer> productIds);
}
