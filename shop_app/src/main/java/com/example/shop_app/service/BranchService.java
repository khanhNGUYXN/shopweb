package com.example.shop_app.service;

import com.example.shop_app.dto.branch.*;
import com.example.shop_app.entity.Branch;
import com.example.shop_app.entity.BranchInventory;
import com.example.shop_app.entity.Product;
import com.example.shop_app.repository.BranchInventoryRepository;
import com.example.shop_app.repository.BranchRepository;
import com.example.shop_app.repository.ProductRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@Transactional
public class BranchService {
    private static final int EARTH_RADIUS_KM = 6371;

    private final BranchRepository branchRepository;
    private final BranchInventoryRepository branchInventoryRepository;
    private final ProductRepository productRepository;

    public BranchService(BranchRepository branchRepository,
                         BranchInventoryRepository branchInventoryRepository,
                         ProductRepository productRepository) {
        this.branchRepository = branchRepository;
        this.branchInventoryRepository = branchInventoryRepository;
        this.productRepository = productRepository;
    }

    // Lấy danh sách tất cả chi nhánh đang hoạt động
    public List<BranchResponseDto> getAllActiveBranches() {
        return branchRepository.findByIsActiveTrue()
                .stream()
                .map(this::convertToBranchDto)
                .collect(Collectors.toList());
    }

    // Tìm chi nhánh theo ID
    public Optional<Branch> getBranchById(Integer id) {
        return branchRepository.findById(id);
    }

    // Chuyển đổi entity Branch sang BranchResponseDto
    public BranchResponseDto convertToBranchDto(Branch branch) {
        if (branch == null) return null;
        return new BranchResponseDto(
                branch.getId(),
                branch.getName(),
                branch.getPhoneNumber(),
                branch.getAddress(),
                branch.getLatitude(),
                branch.getLongitude(),
                branch.getIsActive()
        );
    }

    /**
     * Tính khoảng cách địa lý theo công thức Haversine (đường cong mặt cầu Trái Đất)
     */
    public double calculateDistanceKm(double lat1, double lon1, double lat2, double lon2) {
        double dLat = Math.toRadians(lat2 - lat1);
        double dLon = Math.toRadians(lon2 - lon1);

        double a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
                Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2)) *
                        Math.sin(dLon / 2) * Math.sin(dLon / 2);

        double c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        double distance = EARTH_RADIUS_KM * c;
        return Math.round(distance * 100.0) / 100.0; // Làm tròn 2 chữ số thập phân
    }

    /**
     * Tìm chi nhánh tối ưu nhất: Gần địa chỉ khách hàng nhất và còn đủ hàng trong kho
     */
    public OptimalFulfillmentResponse findOptimalBranch(CheckFulfillmentRequest request) {
        OptimalFulfillmentResponse response = new OptimalFulfillmentResponse();
        List<Branch> activeBranches = branchRepository.findByIsActiveTrue();

        if (activeBranches.isEmpty()) {
            response.setFulfillmentStatus("OUT_OF_STOCK");
            response.setMessage("Hiện không có chi nhánh nào hoạt động trong hệ thống.");
            return response;
        }

        double userLat = request.getLatitude() != null ? request.getLatitude() : 21.0285; // Mặc định Hà Nội nếu chưa có
        double userLng = request.getLongitude() != null ? request.getLongitude() : 105.8542;
        List<CartCheckItemDto> requestedItems = request.getItems() != null ? request.getItems() : Collections.emptyList();

        List<BranchFulfillmentDto> options = new ArrayList<>();
        Branch bestBranch = null;
        double minDistance = Double.MAX_VALUE;

        for (Branch branch : activeBranches) {
            double dist = calculateDistanceKm(userLat, userLng, branch.getLatitude(), branch.getLongitude());

            boolean hasFullStock = true;
            int availableCount = 0;
            StringBuilder stockMsg = new StringBuilder();

            for (CartCheckItemDto item : requestedItems) {
                if (item.getProductId() == null || item.getQuantity() == null || item.getQuantity() <= 0) {
                    continue;
                }
                Optional<BranchInventory> invOpt = branchInventoryRepository.findByBranchIdAndProductId(branch.getId(), item.getProductId());
                int currentStock = invOpt.map(BranchInventory::getStockQuantity).orElse(0);

                if (currentStock >= item.getQuantity()) {
                    availableCount++;
                } else {
                    hasFullStock = false;
                    stockMsg.append(String.format("Sản phẩm ID %d chỉ còn %d (cần %d); ", item.getProductId(), currentStock, item.getQuantity()));
                }
            }

            BranchFulfillmentDto dto = new BranchFulfillmentDto();
            dto.setBranch(convertToBranchDto(branch));
            dto.setDistanceKm(dist);
            dto.setHasFullStock(hasFullStock);
            dto.setAvailableProductCount(availableCount);
            dto.setTotalRequestedProductCount(requestedItems.size());
            dto.setStatusMessage(hasFullStock ? "Còn đủ hàng trong kho" : stockMsg.toString());
            options.add(dto);

            // Ưu tiên chọn chi nhánh có đủ toàn bộ hàng và khoảng cách gần nhất
            if (hasFullStock && dist < minDistance) {
                minDistance = dist;
                bestBranch = branch;
            }
        }

        // Sắp xếp các lựa chọn theo khoảng cách tăng dần
        options.sort(Comparator.comparingDouble(BranchFulfillmentDto::getDistanceKm));
        response.setBranchOptions(options);

        if (bestBranch != null) {
            response.setSelectedBranch(convertToBranchDto(bestBranch));
            response.setDistanceKm(minDistance);
            response.setFulfillmentStatus("OPTIMAL");
            response.setMessage(String.format("Đơn hàng sẽ được xuất kho và giao từ %s (Cách bạn %.1f km, còn đủ hàng).",
                    bestBranch.getName(), minDistance));
        } else {
            // Không có chi nhánh nào có đủ 100% giỏ hàng -> Chọn chi nhánh gần nhất có nhiều sản phẩm nhất
            BranchFulfillmentDto partialBest = options.stream()
                    .filter(b -> b.getAvailableProductCount() > 0)
                    .findFirst()
                    .orElse(options.get(0));

            response.setSelectedBranch(partialBest.getBranch());
            response.setDistanceKm(partialBest.getDistanceKm());
            response.setFulfillmentStatus(partialBest.getAvailableProductCount() > 0 ? "PARTIAL_STOCK" : "OUT_OF_STOCK");
            response.setMessage(String.format("Không có chi nhánh nào có đủ toàn bộ mẫu đơn. %s gần bạn nhất (%.1f km) có sẵn %d/%d sản phẩm.",
                    partialBest.getBranch().getName(), partialBest.getDistanceKm(),
                    partialBest.getAvailableProductCount(), requestedItems.size()));
        }

        return response;
    }

    /**
     * Lấy danh sách tồn kho của một chi nhánh
     */
    public List<BranchInventory> getInventoryByBranch(Integer branchId) {
        return branchInventoryRepository.findByBranchId(branchId);
    }

    /**
     * Cập nhật tồn kho của một sản phẩm tại một chi nhánh
     */
    public BranchInventory updateInventory(Integer branchId, Integer productId, int quantity) {
        Branch branch = branchRepository.findById(branchId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy chi nhánh ID: " + branchId));
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy sản phẩm ID: " + productId));

        BranchInventory inventory = branchInventoryRepository.findByBranchIdAndProductId(branchId, productId)
                .orElseGet(() -> new BranchInventory(branch, product, 0));

        inventory.setStockQuantity(Math.max(0, quantity));
        inventory.setUpdatedAt(LocalDateTime.now());
        BranchInventory saved = branchInventoryRepository.save(inventory);

        // Đồng bộ tổng tồn kho toàn chuỗi về bảng products
        syncProductTotalStock(productId);

        return saved;
    }

    /**
     * Điều chuyển tồn kho giữa 2 chi nhánh
     */
    public void transferInventory(Integer fromBranchId, Integer toBranchId, Integer productId, int quantity) {
        if (fromBranchId.equals(toBranchId)) {
            throw new IllegalArgumentException("Chi nhánh gửi và chi nhánh nhận không được trùng nhau!");
        }
        if (quantity <= 0) {
            throw new IllegalArgumentException("Số lượng điều chuyển phải lớn hơn 0!");
        }

        BranchInventory fromInv = branchInventoryRepository.findByBranchIdAndProductId(fromBranchId, productId)
                .orElseThrow(() -> new RuntimeException("Sản phẩm chưa có trong kho của chi nhánh xuất hàng"));

        if (fromInv.getStockQuantity() < quantity) {
            throw new RuntimeException(String.format("Kho xuất không đủ hàng! Hiện chỉ còn %d chiếc.", fromInv.getStockQuantity()));
        }

        Branch toBranch = branchRepository.findById(toBranchId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy chi nhánh nhận ID: " + toBranchId));
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy sản phẩm ID: " + productId));

        BranchInventory toInv = branchInventoryRepository.findByBranchIdAndProductId(toBranchId, productId)
                .orElseGet(() -> new BranchInventory(toBranch, product, 0));

        fromInv.setStockQuantity(fromInv.getStockQuantity() - quantity);
        toInv.setStockQuantity(toInv.getStockQuantity() + quantity);

        branchInventoryRepository.save(fromInv);
        branchInventoryRepository.save(toInv);
    }

    /**
     * Đồng bộ tổng tồn kho = Tổng số lượng các chi nhánh vào products.stock_quantity
     */
    private void syncProductTotalStock(Integer productId) {
        List<BranchInventory> allInventories = branchInventoryRepository.findByProductId(productId);
        int total = allInventories.stream().mapToInt(BranchInventory::getStockQuantity).sum();
        productRepository.findById(productId).ifPresent(p -> {
            p.setStockQuantity(total);
            productRepository.save(p);
        });
    }

    /**
     * Trừ kho chi nhánh khi đơn hàng được đặt
     */
    public void deductBranchStock(Integer branchId, Integer productId, int quantity) {
        BranchInventory inv = branchInventoryRepository.findByBranchIdAndProductId(branchId, productId)
                .orElseThrow(() -> new RuntimeException("Sản phẩm ID " + productId + " không tồn tại ở kho chi nhánh ID " + branchId));
        if (inv.getStockQuantity() < quantity) {
            throw new RuntimeException("Kho chi nhánh không đủ số lượng tồn cho sản phẩm ID: " + productId);
        }
        inv.setStockQuantity(inv.getStockQuantity() - quantity);
        branchInventoryRepository.save(inv);
        syncProductTotalStock(productId);
    }
}
