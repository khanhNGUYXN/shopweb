package com.example.shop_app.service;

import com.example.shop_app.entity.*;
import com.example.shop_app.enums.OrderStatus;
import com.example.shop_app.repository.OrderDetailRepository;
import com.example.shop_app.repository.OrderRepository;
import com.example.shop_app.repository.ProductRepository;
import com.example.shop_app.repository.ProductViewLogRepository;
import com.example.shop_app.response.RecommendationResponseDto;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class RecommendationService {

    public static final String STRATEGY_PURCHASE_HISTORY = "PURCHASE_HISTORY";
    public static final String STRATEGY_VIEW_HISTORY = "VIEW_HISTORY";
    public static final String STRATEGY_CURRENT_PRODUCT = "CURRENT_PRODUCT";
    public static final String STRATEGY_POPULAR = "POPULAR";

    @Autowired
    private ProductRepository productRepository;

    @Autowired
    private OrderRepository orderRepository;

    @Autowired
    private OrderDetailRepository orderDetailRepository;

    @Autowired
    private ProductViewLogRepository productViewLogRepository;

    /**
     * Ghi nhận lượt xem sản phẩm cho người dùng đã đăng nhập.
     */
    public void recordProductView(User user, Integer productId) {
        if (user == null || productId == null) {
            return;
        }
        Optional<Product> productOpt = productRepository.findById(productId);
        if (productOpt.isEmpty()) {
            return;
        }
        Product product = productOpt.get();
        ProductViewLog log = productViewLogRepository.findByUserAndProduct(user, product)
                .orElseGet(() -> new ProductViewLog(user, product, 0, LocalDateTime.now()));
        log.setViewCount((log.getViewCount() == null ? 0 : log.getViewCount()) + 1);
        log.setLastViewedAt(LocalDateTime.now());
        productViewLogRepository.save(log);
    }

    /**
     * Lấy danh sách sản phẩm gợi ý theo thứ tự ưu tiên:
     * 1. Lịch sử mua hàng (nếu user đã đăng nhập và có đơn hàng hợp lệ)
     * 2. Lịch sử xem (từ DB hoặc danh sách viewedIds trên trình duyệt)
     * 3. Sản phẩm đang xem (nếu có currentProductId)
     * 4. Sản phẩm phổ biến / mới nhất (fallback)
     */
    public RecommendationResponseDto getRecommendations(
            User user,
            Integer currentProductId,
            List<Integer> clientViewedIds,
            int limit
    ) {
        int safeLimit = Math.max(1, Math.min(limit, 20));
        List<Product> allProducts = productRepository.findAll();
        if (allProducts.isEmpty()) {
            return new RecommendationResponseDto(STRATEGY_POPULAR, "Gợi ý dành cho bạn", "Chưa có sản phẩm", List.of());
        }

        // 1. Ưu tiên lịch sử mua hàng cho tài khoản đã có log mua hàng
        if (user != null) {
            List<OrderDetail> userPurchaseDetails = getValidOrderDetailsForUser(user);
            if (!userPurchaseDetails.isEmpty()) {
                List<Product> recommended = recommendByPurchaseHistory(
                        allProducts, userPurchaseDetails, currentProductId, safeLimit
                );
                return new RecommendationResponseDto(
                        STRATEGY_PURCHASE_HISTORY,
                        "Gợi ý dành riêng cho bạn",
                        "Dựa trên lịch sử mua hàng của bạn",
                        recommended
                );
            }
        }

        // 2. Tài khoản chưa có log mua hàng (hoặc khách) -> Dựa vào lịch sử xem
        Map<Integer, Double> viewWeights = buildViewWeights(user, clientViewedIds, currentProductId);
        if (!viewWeights.isEmpty()) {
            List<Product> recommended = recommendByWeightedSignals(
                    allProducts, viewWeights, Collections.emptyMap(), currentProductId, safeLimit
            );
            return new RecommendationResponseDto(
                    STRATEGY_VIEW_HISTORY,
                    "Có thể bạn quan tâm",
                    "Dựa trên lịch sử xem gần đây",
                    recommended
            );
        }

        // 3. Chưa có cả lịch sử mua & lịch sử xem -> Dựa trên sản phẩm đang xem (nếu có)
        if (currentProductId != null) {
            Optional<Product> currentOpt = allProducts.stream()
                    .filter(p -> Objects.equals(p.getId(), currentProductId))
                    .findFirst();
            if (currentOpt.isPresent()) {
                List<Product> recommended = recommendByCurrentProduct(allProducts, currentOpt.get(), safeLimit);
                return new RecommendationResponseDto(
                        STRATEGY_CURRENT_PRODUCT,
                        "Sản phẩm tương tự",
                        "Dựa trên sản phẩm bạn đang xem",
                        recommended
                );
            }
        }

        // 4. Fallback cuối cùng: sản phẩm nổi bật / bán chạy
        List<Product> popular = recommendPopular(allProducts, currentProductId, safeLimit);
        return new RecommendationResponseDto(
                STRATEGY_POPULAR,
                "Sản phẩm nổi bật",
                "Được nhiều khách hàng yêu thích",
                popular
        );
    }

    private List<OrderDetail> getValidOrderDetailsForUser(User user) {
        List<Order> orders = orderRepository.findByUserOrderByIdDesc(user);
        List<OrderDetail> details = new ArrayList<>();
        for (Order order : orders) {
            if (order.getStatus() != null && order.getStatus() == OrderStatus.CANCELED.getValue()) {
                continue;
            }
            details.addAll(orderDetailRepository.findByOrder(order));
        }
        return details;
    }

    private List<Product> recommendByPurchaseHistory(
            List<Product> allProducts,
            List<OrderDetail> userDetails,
            Integer currentProductId,
            int limit
    ) {
        Map<Integer, Double> purchasedProductWeights = new HashMap<>();
        for (OrderDetail detail : userDetails) {
            if (detail.getProduct() == null) continue;
            int qty = detail.getNumberOfProducts() != null ? detail.getNumberOfProducts() : 1;
            purchasedProductWeights.merge(detail.getProduct().getId(), (double) qty, Double::sum);
        }

        // Collaborative filtering: tìm các sản phẩm thường được mua cùng bởi những người dùng khác
        Map<Integer, Double> coPurchaseScores = computeCoPurchaseScores(purchasedProductWeights.keySet());

        return recommendByWeightedSignals(
                allProducts,
                purchasedProductWeights,
                coPurchaseScores,
                currentProductId,
                limit
        );
    }

    private Map<Integer, Double> computeCoPurchaseScores(Set<Integer> userPurchasedIds) {
        if (userPurchasedIds.isEmpty()) {
            return Collections.emptyMap();
        }
        List<OrderDetail> allDetails = orderDetailRepository.findAll();
        Map<Integer, List<OrderDetail>> detailsByOrder = new HashMap<>();
        for (OrderDetail detail : allDetails) {
            if (detail.getOrder() == null || detail.getProduct() == null) continue;
            Integer status = detail.getOrder().getStatus();
            if (status != null && status == OrderStatus.CANCELED.getValue()) continue;
            detailsByOrder.computeIfAbsent(detail.getOrder().getId(), k -> new ArrayList<>()).add(detail);
        }

        Map<Integer, Double> coScores = new HashMap<>();
        for (List<OrderDetail> orderItems : detailsByOrder.values()) {
            boolean sharesProduct = orderItems.stream()
                    .anyMatch(d -> userPurchasedIds.contains(d.getProduct().getId()));
            if (!sharesProduct) continue;

            for (OrderDetail item : orderItems) {
                Integer pid = item.getProduct().getId();
                if (!userPurchasedIds.contains(pid)) {
                    int qty = item.getNumberOfProducts() != null ? item.getNumberOfProducts() : 1;
                    coScores.merge(pid, (double) qty, Double::sum);
                }
            }
        }
        return coScores;
    }

    private Map<Integer, Double> buildViewWeights(
            User user,
            List<Integer> clientViewedIds,
            Integer currentProductId
    ) {
        Map<Integer, Double> weights = new LinkedHashMap<>();

        if (user != null) {
            List<ProductViewLog> logs = productViewLogRepository.findByUserOrderByLastViewedAtDesc(user);
            for (int i = 0; i < logs.size(); i++) {
                ProductViewLog log = logs.get(i);
                if (log.getProduct() == null) continue;
                Integer pid = log.getProduct().getId();
                if (Objects.equals(pid, currentProductId)) continue;
                double recencyBoost = Math.max(0.5, 2.0 - i * 0.1);
                double countScore = log.getViewCount() != null ? Math.min(log.getViewCount(), 5) : 1.0;
                weights.merge(pid, countScore * recencyBoost, Double::sum);
            }
        }

        if (clientViewedIds != null) {
            for (int i = 0; i < clientViewedIds.size(); i++) {
                Integer pid = clientViewedIds.get(i);
                if (pid == null || Objects.equals(pid, currentProductId)) continue;
                double recencyBoost = Math.max(0.4, 1.5 - i * 0.08);
                weights.putIfAbsent(pid, recencyBoost);
            }
        }

        return weights;
    }

    /**
     * Hàm chấm điểm chung cho cảPurchase History và View History:
     * kết hợp trọng số danh mục, độ tương đồng giá, điểm collaborative (nếu có),
     * và ưu tiên sản phẩm mới chưa từng mua/xem.
     */
    private List<Product> recommendByWeightedSignals(
            List<Product> allProducts,
            Map<Integer, Double> signalProductWeights,
            Map<Integer, Double> collaborativeScores,
            Integer currentProductId,
            int limit
    ) {
        Map<Integer, Product> productById = allProducts.stream()
                .collect(Collectors.toMap(Product::getId, p -> p, (a, b) -> a));

        Map<Integer, Double> categoryWeights = new HashMap<>();
        double totalWeight = 0.0;
        double weightedPriceSum = 0.0;

        for (Map.Entry<Integer, Double> entry : signalProductWeights.entrySet()) {
            Product p = productById.get(entry.getKey());
            if (p == null) continue;
            double w = entry.getValue();
            if (p.getCategory() != null) {
                categoryWeights.merge(p.getCategory().getId(), w, Double::sum);
            }
            if (p.getPrice() != null) {
                weightedPriceSum += p.getPrice().doubleValue() * w;
                totalWeight += w;
            }
        }

        double maxCatWeight = categoryWeights.values().stream().mapToDouble(Double::doubleValue).max().orElse(1.0);
        double maxCollabScore = collaborativeScores.values().stream().mapToDouble(Double::doubleValue).max().orElse(1.0);
        double avgPrice = totalWeight > 0 ? weightedPriceSum / totalWeight : 0.0;

        return allProducts.stream()
                .filter(p -> !Objects.equals(p.getId(), currentProductId))
                .sorted(Comparator.comparingDouble((Product p) -> {
                    double score = 0.0;
                    if (p.getCategory() != null && categoryWeights.containsKey(p.getCategory().getId())) {
                        score += 10.0 * (categoryWeights.get(p.getCategory().getId()) / maxCatWeight);
                    }
                    if (collaborativeScores.containsKey(p.getId())) {
                        score += 15.0 * (collaborativeScores.get(p.getId()) / maxCollabScore);
                    }
                    if (avgPrice > 0 && p.getPrice() != null) {
                        score += computePriceSimilarity(p.getPrice(), avgPrice) * 4.0;
                    }
                    // Ưu tiên sản phẩm user chưa mua/chưa xem
                    if (signalProductWeights.containsKey(p.getId())) {
                        score -= 8.0;
                    }
                    return score;
                }).reversed().thenComparing(Product::getId, Comparator.reverseOrder()))
                .limit(limit)
                .collect(Collectors.toList());
    }

    private List<Product> recommendByCurrentProduct(List<Product> allProducts, Product current, int limit) {
        Integer currentCatId = current.getCategory() != null ? current.getCategory().getId() : null;
        double currentPrice = current.getPrice() != null ? current.getPrice().doubleValue() : 0.0;
        Set<String> currentTokens = tokenize(current.getName());

        return allProducts.stream()
                .filter(p -> !Objects.equals(p.getId(), current.getId()))
                .sorted(Comparator.comparingDouble((Product p) -> {
                    double score = 0.0;
                    if (currentCatId != null && p.getCategory() != null
                            && Objects.equals(p.getCategory().getId(), currentCatId)) {
                        score += 15.0;
                    }
                    if (!currentTokens.isEmpty()) {
                        Set<String> tokens = tokenize(p.getName());
                        long overlap = tokens.stream().filter(currentTokens::contains).count();
                        score += 5.0 * ((double) overlap / currentTokens.size());
                    }
                    if (currentPrice > 0 && p.getPrice() != null) {
                        score += computePriceSimilarity(p.getPrice(), currentPrice) * 5.0;
                    }
                    return score;
                }).reversed().thenComparing(Product::getId, Comparator.reverseOrder()))
                .limit(limit)
                .collect(Collectors.toList());
    }

    private List<Product> recommendPopular(List<Product> allProducts, Integer currentProductId, int limit) {
        Map<Integer, Integer> soldCounts = new HashMap<>();
        for (OrderDetail detail : orderDetailRepository.findAll()) {
            if (detail.getProduct() == null || detail.getOrder() == null) continue;
            Integer status = detail.getOrder().getStatus();
            if (status != null && status == OrderStatus.CANCELED.getValue()) continue;
            int qty = detail.getNumberOfProducts() != null ? detail.getNumberOfProducts() : 1;
            soldCounts.merge(detail.getProduct().getId(), qty, Integer::sum);
        }

        return allProducts.stream()
                .filter(p -> !Objects.equals(p.getId(), currentProductId))
                .sorted(Comparator.comparingInt((Product p) -> soldCounts.getOrDefault(p.getId(), 0))
                        .reversed()
                        .thenComparing(Product::getId, Comparator.reverseOrder()))
                .limit(limit)
                .collect(Collectors.toList());
    }

    private double computePriceSimilarity(BigDecimal price, double targetPrice) {
        if (targetPrice <= 0) return 0.0;
        double diffRatio = Math.abs(price.doubleValue() - targetPrice) / targetPrice;
        return Math.max(0.0, 1.0 - diffRatio);
    }

    private Set<String> tokenize(String text) {
        if (text == null || text.isBlank()) return Collections.emptySet();
        return Arrays.stream(text.toLowerCase(Locale.ROOT).split("\\s+"))
                .filter(s -> s.length() > 1)
                .collect(Collectors.toSet());
    }
}
