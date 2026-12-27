// src/services/apiService.ts
// Import axios để thực hiện các HTTP request tới backend và dịch vụ bên thứ ba
import axios from 'axios';

// Interface mô tả dữ liệu Danh mục và Sản phẩm cơ bản
export interface Category {
    id: number;
    name: string;
}

export interface Product {
  id: number;
  name: string;
  image: string;
  size: string;
  color: string;
  quantity: number;
  price: number;
}

// Gọi API GET /categories/all để lấy danh sách toàn bộ danh mục từ backend
export const fetchCategories = async (): Promise<Category[]> => {
    try {
      const response = await axios.get('http://localhost:8080/categories/all');
      // Trả về mảng danh mục nằm trong response.data.data
      return response.data.data;
    } catch (error) {
      console.error('Lỗi khi lấy danh mục:', error);
      throw error;
    }
  };
  

// Hàm mẫu lấy danh sách sản phẩm từ endpoint giả lập
export const fetchProducts = async (): Promise<Product[]> => {
  try {
    const response = await axios.get<Product[]>('https://api.example.com/products');
    return response.data;
  } catch (error) {
    console.error('Lỗi khi lấy sản phẩm:', error);
    throw error;
  }
};

// ==================== ĐÁNH GIÁ & SẢN PHẨM LIÊN QUAN ====================
// Các interface định nghĩa cấu trúc đánh giá sản phẩm và payload tạo đánh giá
export interface ReviewItem {
  id: number;
  productId: number;
  userId?: number | null;
  userName: string;
  rating: number;
  comment: string;
  createdAt: string;
  isAnonymous?: boolean;
}

export interface ProductReviewSummary {
  productId: number;
  averageRating: number;
  totalReviews: number;
  reviews: ReviewItem[];
}

export interface CreateReviewPayload {
  productId: number;
  rating: number;
  comment: string;
  userName?: string;
  isAnonymous?: boolean;
}

// Gọi API GET /api/v1/reviews/product/{productId} lấy danh sách và thống kê đánh giá của sản phẩm
export const fetchProductReviews = async (productId: number): Promise<ProductReviewSummary> => {
  try {
    const response = await axios.get(`http://localhost:8080/api/v1/reviews/product/${productId}`);
    return response.data.data;
  } catch (error) {
    console.error('Lỗi khi lấy đánh giá sản phẩm:', error);
    throw error;
  }
};

// Gọi API POST /api/v1/reviews gửi đánh giá mới; đính kèm Bearer accessToken nếu người dùng đã đăng nhập
export const submitProductReview = async (
  payload: CreateReviewPayload,
  token?: string | null
): Promise<ReviewItem> => {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  const response = await axios.post(`http://localhost:8080/api/v1/reviews`, payload, { headers });
  return response.data.data;
};

// Interface mô tả sản phẩm tương tự trả về từ hệ thống gợi ý
export interface RelatedProduct {
  id: number;
  name: string;
  price: number;
  thumbnail: string;
  category?: {
    id: number;
    name: string;
  };
}

// Gọi API GET /api/v1/products/{productId}/related lấy danh sách sản phẩm tương tự theo limit
export const fetchRelatedProducts = async (
  productId: number,
  limit: number = 4
): Promise<RelatedProduct[]> => {
  try {
    const response = await axios.get(
      `http://localhost:8080/api/v1/products/${productId}/related?limit=${limit}`
    );
    return response.data.data || [];
  } catch (error) {
    console.error('Lỗi khi lấy sản phẩm tương tự:', error);
    return [];
  }
};

// ==================== THANH TOÁN VIETQR SANDBOX ====================
// Interface dữ liệu tạo mã QR và trạng thái thanh toán đơn hàng
export interface QrPaymentData {
  orderId: number;
  amount: number;
  qrUrl: string;
  bankId: string;
  accountNo: string;
  accountName: string;
  description: string;
  paymentStatus: string;
  transactionId: string;
  expiresInSeconds: number;
}

export interface PaymentStatusData {
  orderId: number;
  paymentStatus: string;
  orderStatus: number;
  isPaid: boolean;
  message: string;
}

// Gọi API POST /api/v1/payments/create_qr để khởi tạo mã thanh toán VietQR cho orderId
export const createQrPayment = async (orderId: number): Promise<QrPaymentData> => {
  const response = await axios.post('http://localhost:8080/api/v1/payments/create_qr', { orderId });
  return response.data.data;
};

// Gọi API GET /api/v1/payments/check_status/{orderId} để polling kiểm tra trạng thái thanh toán
export const checkPaymentStatus = async (orderId: number): Promise<PaymentStatusData> => {
  const response = await axios.get(`http://localhost:8080/api/v1/payments/check_status/${orderId}`);
  return response.data.data;
};

// Gọi API POST /api/v1/payments/simulate_success/{orderId} để giả lập thanh toán thành công (sandbox)
export const simulatePaymentSuccess = async (orderId: number): Promise<PaymentStatusData> => {
  const response = await axios.post(`http://localhost:8080/api/v1/payments/simulate_success/${orderId}`);
  return response.data.data;
};

// ==================== ĐA CHI NHÁNH & ĐỊNH TUYẾN BẢN ĐỒ ====================
// Các interface mô tả chi nhánh, phương án đáp ứng tồn kho và payload kiểm tra điều phối

export interface Branch {
  id: number;
  name: string;
  phoneNumber: string;
  address: string;
  latitude: number;
  longitude: number;
  isActive: boolean;
}

export interface BranchFulfillmentOption {
  branch: Branch;
  distanceKm: number;
  hasFullStock: boolean;
  availableProductCount: number;
  totalRequestedProductCount: number;
  statusMessage: string;
}

export interface OptimalFulfillmentResponse {
  selectedBranch: Branch;
  distanceKm: number;
  fulfillmentStatus: 'OPTIMAL' | 'PARTIAL_STOCK' | 'OUT_OF_STOCK';
  message: string;
  branchOptions: BranchFulfillmentOption[];
}

export interface CheckFulfillmentPayload {
  latitude?: number;
  longitude?: number;
  address?: string;
  items: { productId: number; quantity: number }[];
}

// Gọi API GET /branches/all lấy danh sách chi nhánh đang hoạt động; trả về dữ liệu dự phòng nếu lỗi kết nối
export const fetchActiveBranches = async (): Promise<Branch[]> => {
  try {
    const response = await axios.get('http://localhost:8080/branches/all');
    return response.data.data || [];
  } catch (error) {
    console.error('Lỗi khi lấy danh sách chi nhánh:', error);
    // Fallback data nếu server chưa phản hồi
    return [
      {
        id: 1,
        name: 'Chi nhánh Hai Bà Trưng (Lê Thanh Nghị)',
        phoneNumber: '024 3869 1234',
        address: '164 Lê Thanh Nghị, Phường Đồng Tâm, Quận Hai Bà Trưng, Hà Nội',
        latitude: 20.999518,
        longitude: 105.848037,
        isActive: true,
      },
      {
        id: 2,
        name: 'Chi nhánh Gia Lâm (KĐT Đặng Xá)',
        phoneNumber: '024 3875 5678',
        address: 'Khu đô thị Đặng Xá, Xã Đặng Xá, Huyện Gia Lâm, Hà Nội',
        latitude: 21.016500,
        longitude: 105.945000,
        isActive: true,
      },
    ];
  }
};

// Gọi API POST /branches/check-fulfillment gửi tọa độ/địa chỉ và giỏ hàng để backend chọn chi nhánh tối ưu
export const checkOptimalBranch = async (
  payload: CheckFulfillmentPayload
): Promise<OptimalFulfillmentResponse> => {
  try {
    const response = await axios.post('http://localhost:8080/branches/check-fulfillment', payload);
    return response.data.data;
  } catch (error) {
    console.error('Lỗi khi kiểm tra điều phối chi nhánh:', error);
    throw error;
  }
};

// Chuyển đổi địa chỉ văn bản sang tọa độ (lat, lng) qua OpenStreetMap Nominatim; có fallback theo từ khóa khu vực Hà Nội
export const geocodeAddress = async (
  address: string
): Promise<{ lat: number; lng: number; displayName?: string } | null> => {
  try {
    const cleanAddress = address.trim();
    if (!cleanAddress) return null;

    const query = cleanAddress.toLowerCase().includes('hà nội') || cleanAddress.toLowerCase().includes('ha noi')
      ? cleanAddress
      : `${cleanAddress}, Hà Nội, Việt Nam`;

    const res = await axios.get(
      `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=1`,
      {
        headers: { 'Accept-Language': 'vi,en' },
        timeout: 4000,
      }
    );

    if (res.data && res.data.length > 0) {
      return {
        lat: parseFloat(res.data[0].lat),
        lng: parseFloat(res.data[0].lon),
        displayName: res.data[0].display_name,
      };
    }
  } catch (err) {
    console.warn('Geocoding thất bại qua OpenStreetMap Nominatim, dùng tọa độ mặc định Hà Nội:', err);
  }

  // Phân tích nhẹ theo từ khóa trong địa chỉ nếu không geocode online được
  const lower = address.toLowerCase();
  if (lower.includes('gia lâm') || lower.includes('đặng xá') || lower.includes('long biên') || lower.includes('trâu quỳ')) {
    return { lat: 21.0180, lng: 105.9380 };
  }
  if (lower.includes('hai bà trưng') || lower.includes('lê thanh nghị') || lower.includes('bách khoa') || lower.includes('hoàn kiếm')) {
    return { lat: 21.0010, lng: 105.8490 };
  }
  return { lat: 21.0285, lng: 105.8542 }; // Trung tâm Hà Nội
};

// ==================== HỆ THỐNG GỢI Ý SẢN PHẨM (RECOMMENDATION) ====================
// Kiểu chiến lược gợi ý và cấu trúc phản hồi từ backend

export type RecommendationStrategy =
  | 'PURCHASE_HISTORY'
  | 'VIEW_HISTORY'
  | 'CURRENT_PRODUCT'
  | 'POPULAR';

export interface RecommendationResponse {
  strategy: RecommendationStrategy;
  title: string;
  subtitle: string;
  products: RelatedProduct[];
}

// Khóa lưu trữ lịch sử xem sản phẩm ở localStorage và giới hạn tối đa 20 sản phẩm
const VIEWED_PRODUCTS_KEY = 'viewedProductIds';
const MAX_VIEWED_HISTORY = 20;

// Đọc danh sách productId đã xem gần đây từ localStorage
export const getLocalViewedProductIds = (): number[] => {
  try {
    const raw = localStorage.getItem(VIEWED_PRODUCTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((id) => typeof id === 'number') : [];
  } catch {
    return [];
  }
};

// Ghi nhận lượt xem sản phẩm vào localStorage và đồng bộ lên POST /api/v1/recommendations/view/{productId} nếu có accessToken
export const recordProductView = async (productId: number): Promise<void> => {
  if (!productId || Number.isNaN(productId)) return;

  // 1. Lưu lịch sử xem vào localStorage (hỗ trợ cả khách chưa đăng nhập)
  try {
    const existing = getLocalViewedProductIds().filter((id) => id !== productId);
    const updated = [productId, ...existing].slice(0, MAX_VIEWED_HISTORY);
    localStorage.setItem(VIEWED_PRODUCTS_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage errors
  }

  // 2. Nếu đã đăng nhập, đồng bộ lượt xem lên backend DB
  const token = localStorage.getItem('accessToken');
  if (token) {
    try {
      await axios.post(
        `http://localhost:8080/api/v1/recommendations/view/${productId}`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
    } catch (err) {
      console.warn('Không thể ghi nhận lượt xem lên server:', err);
    }
  }
};

// Gọi API GET /api/v1/recommendations kèm query (limit, currentProductId, viewedIds) và Bearer token nếu có
export const fetchRecommendations = async (options?: {
  currentProductId?: number;
  limit?: number;
}): Promise<RecommendationResponse | null> => {
  try {
    const token = localStorage.getItem('accessToken');
    const viewedIds = getLocalViewedProductIds();

    const params: Record<string, string | number> = {
      limit: options?.limit ?? 8,
    };
    if (options?.currentProductId) {
      params.currentProductId = options.currentProductId;
    }
    if (viewedIds.length > 0) {
      params.viewedIds = viewedIds.join(',');
    }

    const headers: Record<string, string> = {};
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await axios.get('http://localhost:8080/api/v1/recommendations', {
      params,
      headers,
    });
    return response.data.data || null;
  } catch (error) {
    console.error('Lỗi khi lấy gợi ý sản phẩm:', error);
    return null;
  }
};





