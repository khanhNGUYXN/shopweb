package com.example.shop_app.controller;

import com.example.shop_app.dto.branch.*;
import com.example.shop_app.entity.Branch;
import com.example.shop_app.entity.BranchInventory;
import com.example.shop_app.entity.User;
import com.example.shop_app.repository.UserRepository;
import com.example.shop_app.response.ApiResponse;
import com.example.shop_app.service.BranchService;
import com.example.shop_app.service.JwtService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping({"/branches", "/api/v1/branches"})
public class BranchController {

    private final BranchService branchService;
    private final JwtService jwtService;
    private final UserRepository userRepository;

    public BranchController(BranchService branchService, JwtService jwtService, UserRepository userRepository) {
        this.branchService = branchService;
        this.jwtService = jwtService;
        this.userRepository = userRepository;
    }

    /**
     * Lấy danh sách tất cả chi nhánh hoạt động (Dành cho bản đồ và Store locator)
     */
    @GetMapping("/all")
    public ResponseEntity<ApiResponse<List<BranchResponseDto>>> getAllBranches() {
        List<BranchResponseDto> branches = branchService.getAllActiveBranches();
        return ResponseEntity.ok(new ApiResponse<>("Lấy danh sách chi nhánh thành công", branches));
    }

    /**
     * Lấy chi tiết một chi nhánh theo ID
     */
    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<BranchResponseDto>> getBranchById(@PathVariable Integer id) {
        return branchService.getBranchById(id)
                .map(branch -> ResponseEntity.ok(new ApiResponse<>("Tìm thấy chi nhánh", branchService.convertToBranchDto(branch))))
                .orElseGet(() -> ResponseEntity.status(HttpStatus.NOT_FOUND)
                        .body(new ApiResponse<>("Không tìm thấy chi nhánh với ID: " + id, null)));
    }

    /**
     * API điều phối thông minh: Tìm chi nhánh gần nhất và còn đủ hàng trong kho
     */
    @PostMapping("/check-fulfillment")
    public ResponseEntity<ApiResponse<OptimalFulfillmentResponse>> checkFulfillment(@RequestBody CheckFulfillmentRequest request) {
        OptimalFulfillmentResponse response = branchService.findOptimalBranch(request);
        return ResponseEntity.ok(new ApiResponse<>("Kiểm tra điều phối chi nhánh thành công", response));
    }

    /**
     * Lấy danh sách tồn kho theo chi nhánh (Dành cho nhân viên chi nhánh hoặc Admin)
     */
    @GetMapping("/{branchId}/inventory")
    public ResponseEntity<ApiResponse<List<BranchInventory>>> getInventoryByBranch(
            @PathVariable Integer branchId,
            HttpServletRequest request) {

        User currentUser = extractUserFromRequest(request);
        if (currentUser == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }

        // Nếu là nhân viên, chỉ được xem kho của chi nhánh mình
        boolean isAdmin = currentUser.getUserRoles().stream()
                .anyMatch(ur -> ur.getRole().getName().equalsIgnoreCase("ROLE_ADMIN"));
        if (!isAdmin && (currentUser.getBranch() == null || !currentUser.getBranch().getId().equals(branchId))) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(new ApiResponse<>("Bạn không có quyền xem tồn kho của chi nhánh khác!", null));
        }

        List<BranchInventory> inventory = branchService.getInventoryByBranch(branchId);
        return ResponseEntity.ok(new ApiResponse<>("Lấy dữ liệu tồn kho thành công", inventory));
    }

    /**
     * Cập nhật số lượng tồn kho của một sản phẩm tại chi nhánh
     */
    @PutMapping("/{branchId}/inventory/{productId}")
    public ResponseEntity<ApiResponse<BranchInventory>> updateInventory(
            @PathVariable Integer branchId,
            @PathVariable Integer productId,
            @RequestBody Map<String, Integer> payload,
            HttpServletRequest request) {

        User currentUser = extractUserFromRequest(request);
        if (currentUser == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }

        boolean isAdmin = currentUser.getUserRoles().stream()
                .anyMatch(ur -> ur.getRole().getName().equalsIgnoreCase("ROLE_ADMIN"));
        if (!isAdmin && (currentUser.getBranch() == null || !currentUser.getBranch().getId().equals(branchId))) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(new ApiResponse<>("Bạn không có quyền cập nhật kho của chi nhánh khác!", null));
        }

        Integer quantity = payload.get("quantity");
        if (quantity == null || quantity < 0) {
            return ResponseEntity.badRequest().body(new ApiResponse<>("Số lượng tồn kho không hợp lệ!", null));
        }

        BranchInventory updated = branchService.updateInventory(branchId, productId, quantity);
        return ResponseEntity.ok(new ApiResponse<>("Cập nhật tồn kho thành công", updated));
    }

    /**
     * Điều chuyển tồn kho giữa 2 chi nhánh
     */
    @PostMapping("/transfer-inventory")
    public ResponseEntity<ApiResponse<String>> transferInventory(
            @RequestBody Map<String, Object> payload,
            HttpServletRequest request) {

        User currentUser = extractUserFromRequest(request);
        if (currentUser == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }

        Integer fromBranchId = (Integer) payload.get("fromBranchId");
        Integer toBranchId = (Integer) payload.get("toBranchId");
        Integer productId = (Integer) payload.get("productId");
        Integer quantity = (Integer) payload.get("quantity");

        if (fromBranchId == null || toBranchId == null || productId == null || quantity == null || quantity <= 0) {
            return ResponseEntity.badRequest().body(new ApiResponse<>("Thông tin điều chuyển không hợp lệ!", null));
        }

        branchService.transferInventory(fromBranchId, toBranchId, productId, quantity);
        return ResponseEntity.ok(new ApiResponse<>("Điều chuyển kho thành công", "SUCCESS"));
    }

    private User extractUserFromRequest(HttpServletRequest request) {
        String authHeader = request.getHeader("Authorization");
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            return null;
        }
        String token = authHeader.substring(7);
        Optional<String> usernameOpt = jwtService.validateToken(token);
        if (usernameOpt.isEmpty()) {
            return null;
        }
        return userRepository.findByUsername(usernameOpt.get()).orElse(null);
    }
}
