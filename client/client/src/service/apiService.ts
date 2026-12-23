// src/services/apiService.ts
import axios from 'axios';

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
  

export const fetchProducts = async (): Promise<Product[]> => {
  try {
    const response = await axios.get<Product[]>('https://api.example.com/products');
    return response.data;
  } catch (error) {
    console.error('Lỗi khi lấy sản phẩm:', error);
    throw error;
  }
};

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

export const fetchProductReviews = async (productId: number): Promise<ProductReviewSummary> => {
  try {
    const response = await axios.get(`http://localhost:8080/api/v1/reviews/product/${productId}`);
    return response.data.data;
  } catch (error) {
    console.error('Lỗi khi lấy đánh giá sản phẩm:', error);
    throw error;
  }
};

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

export const createQrPayment = async (orderId: number): Promise<QrPaymentData> => {
  const response = await axios.post('http://localhost:8080/api/v1/payments/create_qr', { orderId });
  return response.data.data;
};

export const checkPaymentStatus = async (orderId: number): Promise<PaymentStatusData> => {
  const response = await axios.get(`http://localhost:8080/api/v1/payments/check_status/${orderId}`);
  return response.data.data;
};

export const simulatePaymentSuccess = async (orderId: number): Promise<PaymentStatusData> => {
  const response = await axios.post(`http://localhost:8080/api/v1/payments/simulate_success/${orderId}`);
  return response.data.data;
};

// ==================== MULTI-BRANCH & MAP ROUTING ====================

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

// ==================== RECOMMENDATION SYSTEM ====================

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

const VIEWED_PRODUCTS_KEY = 'viewedProductIds';
const MAX_VIEWED_HISTORY = 20;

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





