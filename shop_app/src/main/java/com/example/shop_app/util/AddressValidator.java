package com.example.shop_app.util;

import java.util.Set;

public class AddressValidator {

    private static final Set<String> GENERIC_KEYWORDS = Set.of(
            "hà nội", "ha noi", "hn",
            "hồ chí minh", "ho chi minh", "tp hcm", "tp.hcm", "tphcm", "hcm", "sài gòn", "sai gon",
            "đà nẵng", "da nang", "danang",
            "hải phòng", "hai phong",
            "cần thơ", "can tho",
            "việt nam", "viet nam", "vietnam",
            "nha trang", "huế", "hue", "quảng ninh", "quang ninh",
            "bình dương", "binh duong", "đồng nai", "dong nai",
            "vũng tàu", "vung tau", "bắc ninh", "bac ninh",
            "thanh hóa", "thanh hoa", "nghệ an", "nghe an"
    );

    public static void validateShippingAddress(String address) {
        if (address == null || address.trim().isEmpty()) {
            throw new IllegalArgumentException("Địa chỉ giao hàng không được để trống!");
        }

        String normalized = address.trim().toLowerCase().replaceAll("\\s+", " ");

        // Kiểm tra độ dài tối thiểu (dưới 10 ký tự)
        if (normalized.length() < 10) {
            throw new IllegalArgumentException("Địa chỉ giao hàng quá chung chung (dưới 10 ký tự). Vui lòng nhập chi tiết số nhà, tên đường, phường/xã!");
        }

        // Kiểm tra trùng từ khóa trong blacklist
        if (GENERIC_KEYWORDS.contains(normalized)) {
            throw new IllegalArgumentException("Địa chỉ giao hàng quá chung chung. Vui lòng nhập chi tiết số nhà, tên đường, phường/xã!");
        }

        // Loại bỏ tiền tố thành phố/tỉnh để kiểm tra chuỗi còn lại
        String stripped = normalized
                .replace("thành phố", "")
                .replace("thanh pho", "")
                .replace("tp.", "")
                .replace("tp", "")
                .replace("tỉnh", "")
                .replace("tinh", "")
                .trim();

        if (GENERIC_KEYWORDS.contains(stripped) || stripped.length() < 4) {
            throw new IllegalArgumentException("Địa chỉ giao hàng chỉ có tên tỉnh/thành phố. Vui lòng nhập chi tiết số nhà, tên đường, phường/xã!");
        }
    }
}
