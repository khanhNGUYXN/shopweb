// Import các hook React, Router, thư viện giải mã JWT, CSS và các hàm gọi API thanh toán VietQR
import React, { useEffect, useState, useMemo } from "react";
import { useNavigate, Link } from "react-router-dom";
import { jwtDecode } from "jwt-decode";
import "./ListOrder.css";
import "../pay/pay.css";
import {
  createQrPayment,
  checkPaymentStatus,
  simulatePaymentSuccess,
  QrPaymentData,
} from "../../service/apiService";

// Định nghĩa kiểu dữ liệu sản phẩm, chi tiết đơn hàng, người dùng và đơn hàng từ backend
interface Product {
  id: number;
  name: string;
  price: number;
  imageUrl: string | null;
}

interface OrderDetail {
  id: number;
  price: number;
  numberOfProducts: number;
  totalMoney: number;
  color: string;
  size: string;
  product: Product;
}

interface User {
  id: number;
  username: string;
}

export interface Order {
  id: number;
  status: number;
  totalMoney: number;
  orderDate: string;
  fullname: string;
  email: string;
  phoneNumber: string;
  address: string;
  note: string;
  shippingMethod: string;
  shippingAddress: string;
  paymentMethod: string;
  paymentStatus?: string;
  active: boolean | null;
  user: User;
  orderDetails: OrderDetail[];
}

// Ánh xạ mã trạng thái đơn hàng sang tên hiển thị tiếng Việt
const orderStatusMapping: { [key: number]: string } = {
  1: "Chờ xác nhận",
  2: "Shipper nhận hàng",
  3: "Hàng đang di chuyển",
  4: "Đã giao thành công",
  5: "Đã hủy đơn",
};

// Trả về màu sắc badge tương ứng với từng trạng thái đơn hàng
const getStatusBadgeStyle = (status: number) => {
  switch (status) {
    case 1:
      return { bg: "#fef3c7", color: "#b45309", border: "#fde68a" }; // Chờ xác nhận: Vàng cam
    case 2:
      return { bg: "#e0f2fe", color: "#0369a1", border: "#bae6fd" }; // Shipper nhận hàng: Xanh dương
    case 3:
      return { bg: "#ede9fe", color: "#6d28d9", border: "#ddd6fe" }; // Hàng đang di chuyển: Tím
    case 4:
      return { bg: "#dcfce7", color: "#15803d", border: "#bbf7d0" }; // Đã giao thành công: Xanh lá
    case 5:
      return { bg: "#fee2e2", color: "#b91c1c", border: "#fecdd3" }; // Đã hủy: Đỏ
    default:
      return { bg: "#f3f4f6", color: "#4b5563", border: "#e5e7eb" };
  }
};

// Số đơn hàng tối đa hiển thị trên mỗi trang
const ORDERS_PER_PAGE = 5;

const ListOrders: React.FC = () => {
  // Hook điều hướng và các state lưu danh sách đơn hàng, trạng thái tải, lỗi
  const navigate = useNavigate();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // States cho phân trang và lọc đơn hàng
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [filterTab, setFilterTab] = useState<"ALL" | "ACTIVE" | "CANCELLED">("ALL");

  // States cho VietQR Sandbox Modal
  const [showQrModal, setShowQrModal] = useState<boolean>(false);
  const [qrPaymentData, setQrPaymentData] = useState<QrPaymentData | null>(null);
  const [timerSeconds, setTimerSeconds] = useState<number>(600);
  const [isPaidSuccess, setIsPaidSuccess] = useState<boolean>(false);
  const [isSimulating, setIsSimulating] = useState<boolean>(false);

  // Hàm lấy danh sách đơn hàng của người dùng hiện tại từ backend
  const fetchOrders = async () => {
    // Kiểm tra accessToken trong localStorage; nếu chưa đăng nhập thì chuyển về trang login
    const token = localStorage.getItem("accessToken");
    if (!token) {
      navigate("/login");
      return;
    }

    // Giải mã JWT để lấy username (trường sub)
    let decoded: any;
    try {
      decoded = jwtDecode(token);
    } catch (err) {
      console.error("Token không hợp lệ:", err);
      navigate("/login");
      return;
    }

    const username = decoded?.sub;
    if (!username) {
      console.error("Không tìm thấy username trong token");
      navigate("/login");
      return;
    }

    try {
      // Gọi API GET /orders/by-user/{username} kèm Bearer token để lấy danh sách đơn hàng
      const response = await fetch(`http://localhost:8080/orders/by-user/${username}`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error("Không thể lấy dữ liệu đơn hàng");
      }

      const data: Order[] = await response.json();
      // Sắp xếp ID giảm dần (đơn hàng có ID càng cao thì ở trên cùng)
      const sortedData = [...data].sort((a, b) => b.id - a.id);
      setOrders(sortedData);
      setLoading(false);
    } catch (err) {
      console.error("Lỗi khi lấy đơn hàng:", err);
      setError("Lỗi khi lấy đơn hàng");
      setLoading(false);
    }
  };

  // Gọi API backend tạo mã QR VietQR và mở modal thanh toán cho đơn hàng
  const handleOpenQrModal = async (orderId: number) => {
    try {
      const qrData = await createQrPayment(orderId);
      setQrPaymentData(qrData);
      setTimerSeconds(qrData.expiresInSeconds || 600);
      setIsPaidSuccess(false);
      setShowQrModal(true);
    } catch (err: any) {
      alert("Không thể tạo mã QR thanh toán: " + (err.message || "Lỗi kết nối"));
    }
  };

  // Countdown timer cho mã QR
  useEffect(() => {
    if (!showQrModal || timerSeconds <= 0) return;
    const interval = setInterval(() => {
      setTimerSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [showQrModal, timerSeconds]);

  // Polling tự động gọi API kiểm tra trạng thái thanh toán từ backend mỗi 2.5 giây
  useEffect(() => {
    if (!showQrModal || isPaidSuccess || !qrPaymentData?.orderId) return;

    const pollInterval = setInterval(async () => {
      try {
        const statusData = await checkPaymentStatus(qrPaymentData.orderId);
        if (statusData.isPaid) {
          setIsPaidSuccess(true);
          fetchOrders();
          setTimeout(() => {
            setShowQrModal(false);
          }, 1600);
        }
      } catch (err) {
        console.error("Lỗi polling trạng thái thanh toán:", err);
      }
    }, 2500);

    return () => clearInterval(pollInterval);
  }, [showQrModal, isPaidSuccess, qrPaymentData]);

  // Gọi API mô phỏng thanh toán thành công (Sandbox) và tải lại danh sách đơn
  const handleSimulatePayment = async () => {
    if (!qrPaymentData?.orderId) return;
    setIsSimulating(true);
    try {
      const res = await simulatePaymentSuccess(qrPaymentData.orderId);
      if (res.isPaid) {
        setIsPaidSuccess(true);
        fetchOrders();
        setTimeout(() => {
          setShowQrModal(false);
        }, 1600);
      }
    } catch (err: any) {
      alert("Không thể mô phỏng thanh toán: " + (err.message || "Lỗi kết nối"));
    } finally {
      setIsSimulating(false);
    }
  };

  // Định dạng thời gian đếm ngược sang chuỗi MM:SS
  const formatTimer = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  // Gọi fetchOrders() khi component mount
  useEffect(() => {
    fetchOrders();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Gửi yêu cầu PUT lên backend để hủy đơn hàng theo orderId và username
  const handleCancelOrder = async (orderId: number) => {
    const confirmCancel = window.confirm("Bạn có muốn hủy đơn hàng này không?");
    if (!confirmCancel) return;

    const token = localStorage.getItem("accessToken");
    if (!token) {
      navigate("/login");
      return;
    }

    let decoded: any;
    try {
      decoded = jwtDecode(token);
    } catch (err) {
      console.error("Token không hợp lệ:", err);
      navigate("/login");
      return;
    }
    const username = decoded?.sub;
    if (!username) {
      console.error("Không tìm thấy username trong token");
      navigate("/login");
      return;
    }

    try {
      // Gọi API PUT /orders/{orderId}/cancel kèm username và Bearer token
      const response = await fetch(
        `http://localhost:8080/orders/${orderId}/cancel?username=${username}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error("Hủy đơn hàng thất bại");
      }

      alert("Hủy đơn hàng thành công!");
      fetchOrders();
    } catch (error) {
      console.error("Lỗi khi hủy đơn hàng:", error);
      alert("Đã có lỗi xảy ra khi hủy đơn hàng");
    }
  };

  // Gửi yêu cầu PUT lên backend đặt lại trạng thái đơn hàng về 1 (Chờ xác nhận) để mua lại
  const handleReorder = async (orderId: number) => {
    const confirmReorder = window.confirm("Bạn có muốn mua lại đơn hàng này không?");
    if (!confirmReorder) return;

    const token = localStorage.getItem("accessToken");
    if (!token) {
      navigate("/login");
      return;
    }

    try {
      // Gọi API PUT /orders/{orderId}/status với body { newStatus: 1 } và Bearer token
      const response = await fetch(`http://localhost:8080/orders/${orderId}/status`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ newStatus: 1 }),
      });

      if (!response.ok) {
        throw new Error("Mua lại đơn hàng thất bại");
      }

      alert("Mua lại đơn hàng thành công!");
      fetchOrders();
    } catch (error) {
      console.error("Lỗi khi mua lại đơn hàng:", error);
      alert("Đã có lỗi xảy ra khi mua lại đơn hàng");
    }
  };

  // Danh sách đơn hàng sau khi lọc và sắp xếp (ID cao nhất lên đầu)
  const filteredOrders = useMemo(() => {
    const sorted = [...orders].sort((a, b) => b.id - a.id);
    if (filterTab === "ACTIVE") return sorted.filter((o) => o.status !== 5);
    if (filterTab === "CANCELLED") return sorted.filter((o) => o.status === 5);
    return sorted;
  }, [orders, filterTab]);

  // Tính toán số trang
  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / ORDERS_PER_PAGE));

  // Cắt đơn hàng cho trang hiện tại (mỗi trang tối đa 5 đơn)
  const paginatedOrders = useMemo(() => {
    const start = (currentPage - 1) * ORDERS_PER_PAGE;
    return filteredOrders.slice(start, start + ORDERS_PER_PAGE);
  }, [filteredOrders, currentPage]);

  // Số lượng theo trạng thái
  const activeCount = orders.filter((o) => o.status !== 5).length;
  const cancelledCount = orders.filter((o) => o.status === 5).length;

  // Xử lý đổi tab lọc
  const handleTabChange = (tab: "ALL" | "ACTIVE" | "CANCELLED") => {
    setFilterTab(tab);
    setCurrentPage(1);
  };

  // Xử lý chuyển trang
  const handlePageChange = (newPage: number) => {
    if (newPage < 1 || newPage > totalPages) return;
    setCurrentPage(newPage);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Định dạng chuỗi ngày giờ theo chuẩn Việt Nam
  const formatDate = (dateStr?: string) => {
    if (!dateStr) return "";
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      return d.toLocaleDateString("vi-VN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return dateStr;
    }
  };

  // Hiển thị trạng thái đang tải hoặc lỗi trước khi render danh sách
  if (loading) return <div className="loading">Đang tải dữ liệu đơn hàng...</div>;
  if (error) return <div className="error">{error}</div>;

  return (
    <div className="order-list">
      {/* Thanh điều hướng quay lại trang tài khoản */}
      <div className="order-top-bar">
        <button
          type="button"
          className="back-to-account-btn"
          onClick={() => navigate("/account")}
        >
          ← Quay lại thông tin tài khoản
        </button>
        <h1 className="order-page-title">Đơn hàng của bạn</h1>
      </div>

      {/* Bộ lọc tab trạng thái */}
      <div className="order-tabs">
        <button
          type="button"
          className={`order-tab-btn ${filterTab === "ALL" ? "active" : ""}`}
          onClick={() => handleTabChange("ALL")}
        >
          Tất cả ({orders.length})
        </button>
        <button
          type="button"
          className={`order-tab-btn ${filterTab === "ACTIVE" ? "active" : ""}`}
          onClick={() => handleTabChange("ACTIVE")}
        >
          Đang xử lý ({activeCount})
        </button>
        <button
          type="button"
          className={`order-tab-btn ${filterTab === "CANCELLED" ? "active" : ""}`}
          onClick={() => handleTabChange("CANCELLED")}
        >
          Đã hủy ({cancelledCount})
        </button>
      </div>

      {/* Danh sách đơn hàng của trang hiện tại (ID cao ở trên cùng, tối đa 5 đơn/trang) */}
      {paginatedOrders.length === 0 ? (
        <div className="order-empty-state">
          <div className="empty-icon">📦</div>
          <h3>Không có đơn hàng nào</h3>
          <p>
            {filterTab === "ALL"
              ? "Bạn chưa có đơn hàng nào trong tài khoản."
              : filterTab === "ACTIVE"
              ? "Bạn không có đơn hàng nào đang trong quá trình xử lý."
              : "Bạn không có đơn hàng nào đã bị hủy."}
          </p>
          <button
            type="button"
            className="continue-shopping-btn"
            onClick={() => navigate("/")}
          >
            Tiếp tục mua sắm
          </button>
        </div>
      ) : (
        paginatedOrders.map((order) => {
          const badgeStyle = getStatusBadgeStyle(order.status);
          const isCancelled = order.status === 5;

          return (
            <div key={order.id} className={`order-item ${isCancelled ? "is-cancelled" : ""}`}>
              {/* Header của thẻ đơn hàng */}
              <div className="order-card-header">
                <div className="order-id-group">
                  <span className="order-id-badge">#{order.id}</span>
                  {order.orderDate && (
                    <span className="order-date-text">{formatDate(order.orderDate)}</span>
                  )}
                </div>
                <span
                  className="order-status-badge"
                  style={{
                    backgroundColor: badgeStyle.bg,
                    color: badgeStyle.color,
                    borderColor: badgeStyle.border,
                  }}
                >
                  {orderStatusMapping[order.status] || order.status}
                </span>
              </div>

              {/* Thông tin phương thức & trạng thái thanh toán */}
              <div className="order-payment-meta">
                <div className="payment-method-tag">
                  {order.paymentMethod === "QR_SANDBOX" ? (
                    <span>📱 Quét mã VietQR</span>
                  ) : (
                    <span>🚚 Thanh toán khi nhận hàng (COD)</span>
                  )}
                </div>
                <div
                  className="payment-status-badge"
                  style={{
                    backgroundColor: order.paymentStatus === "PAID" ? "#dcfce7" : "#fef3c7",
                    color: order.paymentStatus === "PAID" ? "#166534" : "#b45309",
                  }}
                >
                  {order.paymentStatus === "PAID" ? "ĐÃ THANH TOÁN" : "CHỜ THANH TOÁN"}
                </div>
              </div>

              {/* Danh sách sản phẩm trong đơn hàng */}
              <div className="order-products-wrapper">
                {order.orderDetails.map((detail) => (
                  <div key={detail.id} className="order-product-row">
                    <Link
                      to={`/product/${detail.product.id}`}
                      className="order-product-img-link"
                      title={detail.product.name}
                    >
                      <img
                        src={
                          detail.product.imageUrl
                            ? `http://localhost:8080${detail.product.imageUrl}`
                            : "https://via.placeholder.com/70?text=No+Image"
                        }
                        alt={detail.product.name}
                        className="order-product-img"
                      />
                    </Link>
                    <div className="order-product-info">
                      <Link
                        to={`/product/${detail.product.id}`}
                        className="order-product-title-link"
                      >
                        <div className="order-product-title">{detail.product.name}</div>
                      </Link>
                      <div className="order-product-specs">
                        <span className="spec-tag">Màu: {detail.color}</span>
                        <span className="spec-tag">Size: {detail.size}</span>
                        <span className="spec-qty">SL: {detail.numberOfProducts}</span>
                      </div>
                      <div className="order-product-price-mobile">
                        {detail.totalMoney.toLocaleString()}đ
                      </div>
                    </div>
                    <div className="order-product-price-desktop">
                      <div className="line-total">{detail.totalMoney.toLocaleString()}đ</div>
                      {detail.numberOfProducts > 1 && (
                        <div className="unit-price">
                          ({detail.price.toLocaleString()}đ/sp)
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Footer của đơn hàng: Địa chỉ nhận, Tổng tiền & Nút thao tác */}
              <div className="order-card-summary">
                <div className="order-shipping-brief">
                  <div className="shipping-row">
                    <span className="shipping-icon">📍</span>
                    <span className="shipping-text">
                      <strong>{order.fullname}</strong> ({order.phoneNumber}) -{" "}
                      {order.shippingAddress || order.address}
                    </span>
                  </div>
                  {order.note && (
                    <div className="shipping-row order-note-text">
                      <span className="shipping-icon">📝</span>
                      <span className="shipping-text">Ghi chú: {order.note}</span>
                    </div>
                  )}
                </div>

                <div className="order-total-bar">
                  <span className="total-label">Tổng thanh toán:</span>
                  <span className="total-amount">{order.totalMoney.toLocaleString()}đ</span>
                </div>

                <div className="order-actions-bar">
                  {order.paymentMethod === "QR_SANDBOX" &&
                    order.paymentStatus !== "PAID" &&
                    !isCancelled && (
                      <button
                        type="button"
                        className="btn-pay-qr"
                        onClick={() => handleOpenQrModal(order.id)}
                      >
                        📱 Quét mã VietQR
                      </button>
                    )}

                  {!isCancelled ? (
                    <button
                      type="button"
                      className="cancel-button"
                      onClick={() => handleCancelOrder(order.id)}
                    >
                      Hủy đơn hàng
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="reorder-button"
                      onClick={() => handleReorder(order.id)}
                    >
                      Mua lại
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })
      )}

      {/* Logic đổi trang (mỗi 5 đơn hàng) */}
      {totalPages > 1 && (
        <div className="pagination-wrapper">
          <div className="order-pagination">
            <button
              type="button"
              className="pagination-btn nav-btn"
              disabled={currentPage === 1}
              onClick={() => handlePageChange(currentPage - 1)}
            >
              ‹ Trước
            </button>

            <div className="pagination-numbers">
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                <button
                  key={pageNum}
                  type="button"
                  className={`pagination-number-btn ${currentPage === pageNum ? "active" : ""}`}
                  onClick={() => handlePageChange(pageNum)}
                >
                  {pageNum}
                </button>
              ))}
            </div>

            <button
              type="button"
              className="pagination-btn nav-btn"
              disabled={currentPage === totalPages}
              onClick={() => handlePageChange(currentPage + 1)}
            >
              Sau ›
            </button>
          </div>
          <div className="pagination-info">
            Trang {currentPage} / {totalPages} (5 đơn / trang)
          </div>
        </div>
      )}

      {/* ========================================================
          MODAL THANH TOÁN VIETQR SANDBOX TRONG TRANG ĐƠN HÀNG
          ======================================================== */}
      {showQrModal && qrPaymentData && (
        <div className="qr-modal-overlay">
          <div className="qr-modal-content">
            <button
              className="qr-modal-close-btn"
              onClick={() => setShowQrModal(false)}
            >
              ✕
            </button>

            <h3 className="qr-modal-title">Thanh toán VietQR</h3>
            <p className="qr-modal-subtitle">
              Mở ứng dụng Ngân hàng hoặc ví MoMo/ZaloPay để quét mã
            </p>

            <div className="qr-timer-box">
              ⏳ Mã hết hạn sau: <strong>{formatTimer(timerSeconds)}</strong>
            </div>

            {isPaidSuccess ? (
              <div className="qr-paid-success-banner">
                🎉 Thanh toán thành công! Đang cập nhật trạng thái đơn hàng...
              </div>
            ) : (
              <>
                <div className="qr-image-container">
                  <img
                    src={qrPaymentData.qrUrl}
                    alt="VietQR Payment"
                    className="qr-image"
                  />
                </div>

                <div className="qr-details-table">
                  <div className="qr-detail-row">
                    <span className="label">Ngân hàng:</span>
                    <span className="val">{qrPaymentData.bankId} (MBBank)</span>
                  </div>
                  <div className="qr-detail-row">
                    <span className="label">Số tài khoản:</span>
                    <span className="val">{qrPaymentData.accountNo}</span>
                  </div>
                  <div className="qr-detail-row">
                    <span className="label">Chủ tài khoản:</span>
                    <span className="val">{qrPaymentData.accountName}</span>
                  </div>
                  <div className="qr-detail-row">
                    <span className="label">Số tiền:</span>
                    <span className="val highlight">
                      {qrPaymentData.amount.toLocaleString()}đ
                    </span>
                  </div>
                  <div className="qr-detail-row">
                    <span className="label">Nội dung CK:</span>
                    <span className="val" style={{ color: "#2563eb" }}>
                      {qrPaymentData.description}
                    </span>
                  </div>
                </div>

                <div className="qr-polling-status">
                  <div className="spinner-dot"></div>
                  Hệ thống đang tự động lắng nghe giao dịch chuyển khoản...
                </div>

                {/* Nút mô phỏng Sandbox dành cho demo đồ án */}
                <button
                  type="button"
                  className="simulate-success-btn"
                  onClick={handleSimulatePayment}
                  disabled={isSimulating}
                >
                  {isSimulating
                    ? "Đang xử lý..."
                    : "⚡ [Sandbox] Mô phỏng thanh toán thành công"}
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default ListOrders;
