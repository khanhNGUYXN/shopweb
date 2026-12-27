// Import React hooks, Router, giải mã JWT, kiểm tra địa chỉ, API service và bản đồ chi nhánh
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { jwtDecode } from "jwt-decode";
import "./pay.css";
import { checkAddressRuleBased } from "../../service/geminiService";
import {
  createQrPayment,
  checkPaymentStatus,
  simulatePaymentSuccess,
  QrPaymentData,
  Branch,
  OptimalFulfillmentResponse,
  checkOptimalBranch,
  geocodeAddress,
  fetchActiveBranches,
} from "../../service/apiService";
import StoreMap from "../../components/map/StoreMap";

// Kiểu dữ liệu sản phẩm trong giỏ hàng, thông tin người nhận và payload JWT
interface Product {
  productId: number;
  name: string;
  image: string;
  color: string;
  size: string;
  price: number;
  quantity: number;
}

interface UserData {
  full_name: string;
  phone_Number: string;
  address: string;
}

interface TokenPayload {
  sub: string;
}

const Checkout: React.FC = () => {
  // States lưu giỏ hàng, thông tin giao hàng, phương thức thanh toán và trạng thái gửi đơn
  const [products, setProducts] = useState<Product[]>([]);
  const [userInfo, setUserInfo] = useState<UserData>({
    full_name: "",
    phone_Number: "",
    address: "",
  });
  const [paymentMethod, setPaymentMethod] = useState<"COD" | "QR_SANDBOX">("COD");
  const [addressError, setAddressError] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // States cho Address Warning Modal khi thanh toán (Địa chỉ quá sơ sài)
  const [showAddressModal, setShowAddressModal] = useState<boolean>(false);
  const [addressWarningReason, setAddressWarningReason] = useState<string>("");
  const [tempAddress, setTempAddress] = useState<string>("");
  const [modalAddressError, setModalAddressError] = useState<string>("");

  // States cho QR Payment Sandbox Modal
  const [showQrModal, setShowQrModal] = useState<boolean>(false);
  const [qrPaymentData, setQrPaymentData] = useState<QrPaymentData | null>(null);
  const [timerSeconds, setTimerSeconds] = useState<number>(600);
  const [isPaidSuccess, setIsPaidSuccess] = useState<boolean>(false);
  const [isSimulating, setIsSimulating] = useState<boolean>(false);

  // States cho Multi-branch & Map Routing
  const [allBranches, setAllBranches] = useState<Branch[]>([]);
  const [optimalFulfillment, setOptimalFulfillment] = useState<OptimalFulfillmentResponse | null>(null);
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [isCheckingBranch, setIsCheckingBranch] = useState<boolean>(false);
  const [showMiniMap, setShowMiniMap] = useState<boolean>(false);

  const navigate = useNavigate();

  // Kiểm tra tính hợp lệ của accessToken/refreshToken với backend và làm mới token nếu cần
  useEffect(() => {
    const checkAuth = async () => {
      const accessToken = localStorage.getItem("accessToken");
      const refreshToken = localStorage.getItem("refreshToken");

      if (!accessToken) {
        navigate("/login");
        return;
      }

      try {
        // Gọi API POST /auth/introspect để kiểm tra accessToken còn hiệu lực hay không
        const accessResponse = await fetch("http://localhost:8080/auth/introspect", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token: accessToken }),
        });

        if (accessResponse.ok) {
          const accessData = await accessResponse.json();
          if (accessData.valid) {
            getUserInfo(accessToken);
            return;
          }
        }

        if (!refreshToken) {
          navigate("/login");
          return;
        }

        // Nếu accessToken hết hạn, kiểm tra refreshToken qua POST /auth/introspect
        const refreshResponse = await fetch("http://localhost:8080/auth/introspect", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token: refreshToken }),
        });

        if (refreshResponse.ok) {
          const refreshData = await refreshResponse.json();
          if (refreshData.valid) {
            // Gọi API POST /auth/refresh-token để lấy cặp token mới và lưu vào localStorage
            const tokenResponse = await fetch("http://localhost:8080/auth/refresh-token", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ refreshToken }),
            });

            if (tokenResponse.ok) {
              const tokenData = await tokenResponse.json();
              localStorage.setItem("accessToken", tokenData.accessToken);
              localStorage.setItem("refreshToken", tokenData.refreshToken);
              getUserInfo(tokenData.accessToken);
              return;
            }
          }
        }

        navigate("/login");
      } catch (error) {
        console.error("Lỗi kiểm tra token:", error);
        navigate("/login");
      }
    };

    checkAuth();
  }, [navigate]);

  // Lấy danh sách sản phẩm từ localStorage và tải danh sách chi nhánh đang hoạt động từ backend
  useEffect(() => {
    const storedProducts = localStorage.getItem("cart");
    if (storedProducts) {
      setProducts(JSON.parse(storedProducts));
    }
    fetchActiveBranches().then((b) => setAllBranches(b));
  }, []);

  // Chuyển đổi địa chỉ sang tọa độ và gọi backend tìm chi nhánh tối ưu gần nhất còn đủ hàng
  const handleCheckBranchRouting = async (addressToCheck?: string) => {
    const targetAddress = (addressToCheck !== undefined ? addressToCheck : userInfo.address || "").trim();
    if (!targetAddress || products.length === 0) return;

    setIsCheckingBranch(true);
    try {
      // Geocode địa chỉ sang lat/lng (mặc định Hà Nội nếu không phân giải được)
      const coords = await geocodeAddress(targetAddress);
      const lat = coords?.lat || 21.0285;
      const lng = coords?.lng || 105.8542;
      setUserCoords({ lat, lng });

      // Gọi API backend kiểm tra tồn kho và khoảng cách từng chi nhánh cho giỏ hàng hiện tại
      const fulfillmentResult = await checkOptimalBranch({
        address: targetAddress,
        latitude: lat,
        longitude: lng,
        items: products.map((p) => ({
          productId: p.productId,
          quantity: p.quantity,
        })),
      });

      setOptimalFulfillment(fulfillmentResult);
    } catch (err) {
      console.warn("Lỗi kiểm tra chi nhánh điều phối:", err);
    } finally {
      setIsCheckingBranch(false);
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

  // Polling tự động gọi API backend kiểm tra trạng thái thanh toán QR mỗi 2.5 giây
  useEffect(() => {
    if (!showQrModal || isPaidSuccess || !qrPaymentData?.orderId) return;

    const pollInterval = setInterval(async () => {
      try {
        const statusData = await checkPaymentStatus(qrPaymentData.orderId);
        if (statusData.isPaid) {
          setIsPaidSuccess(true);
          localStorage.removeItem("cart");
          window.dispatchEvent(new Event("cartUpdated"));
          setTimeout(() => {
            setShowQrModal(false);
            navigate("/order-confirmation");
          }, 1600);
        }
      } catch (err) {
        console.error("Lỗi polling trạng thái thanh toán:", err);
      }
    }, 2500);

    return () => clearInterval(pollInterval);
  }, [showQrModal, isPaidSuccess, qrPaymentData, navigate]);

  // Giải mã token lấy username và gọi GET /users/username/{username} để điền sẵn thông tin người nhận
  const getUserInfo = (token: string) => {
    try {
      const decodedToken = jwtDecode<TokenPayload>(token);
      const username = decodedToken.sub;

      fetch(`http://localhost:8080/users/username/${username}`, {
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      })
        .then((response) => response.json())
        .then((data) => {
          setUserInfo({
            full_name: data.full_name || "",
            phone_Number: data.phone_number || "",
            address: data.address || "",
          });
        })
        .catch((err) => console.error("Lỗi khi lấy thông tin user:", err));
    } catch (error) {
      console.error("Lỗi giải mã token:", error);
    }
  };

  // Tính tổng tiền
  const totalPrice = products.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  // Format thời gian đếm ngược MM:SS
  const formatTimer = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  // Đóng modal cảnh báo địa chỉ và trỏ focus về ô nhập địa chỉ trên form
  const handleCloseAddressModal = () => {
    setShowAddressModal(false);
    const inputEl = document.getElementById("checkout-address-input");
    if (inputEl) {
      inputEl.focus();
    }
  };

  // Xác nhận cập nhật địa chỉ từ dialog và tiếp tục đặt hàng
  const handleConfirmAddressInModal = () => {
    const trimmed = tempAddress.trim();
    const check = checkAddressRuleBased(trimmed);
    if (!check.isValid) {
      setModalAddressError(check.reason);
      return;
    }

    setUserInfo((prev) => ({ ...prev, address: trimmed }));
    setShowAddressModal(false);
    setAddressError("");
    setModalAddressError("");

    // Tiến hành tạo đơn hàng ngay với địa chỉ mới
    handleOrder(trimmed);
  };

  // Xử lý nút "Mô phỏng thanh toán thành công" (Sandbox)
  const handleSimulatePayment = async () => {
    if (!qrPaymentData?.orderId) return;
    setIsSimulating(true);
    try {
      const res = await simulatePaymentSuccess(qrPaymentData.orderId);
      if (res.isPaid) {
        setIsPaidSuccess(true);
        localStorage.removeItem("cart");
        window.dispatchEvent(new Event("cartUpdated"));
        setTimeout(() => {
          setShowQrModal(false);
          navigate("/order-confirmation");
        }, 1600);
      }
    } catch (err: any) {
      console.error("Lỗi mô phỏng thanh toán:", err);
      alert("Không thể mô phỏng thanh toán: " + (err.message || "Lỗi kết nối"));
    } finally {
      setIsSimulating(false);
    }
  };

  // Kiểm tra dữ liệu đầu vào, tạo payload đơn hàng và gửi POST /orders/create lên backend
  const handleOrder = async (overrideAddress?: string) => {
    setAddressError("");

    const token = localStorage.getItem("accessToken");
    if (!token) {
      navigate("/login");
      return;
    }

    if (products.length === 0) {
      alert("Giỏ hàng của bạn đang trống!");
      return;
    }

    if (!userInfo.full_name.trim()) {
      alert("Vui lòng nhập họ và tên người nhận!");
      return;
    }

    if (!userInfo.phone_Number.trim()) {
      alert("Vui lòng nhập số điện thoại nhận hàng!");
      return;
    }

    const currentAddress = (
      overrideAddress !== undefined ? overrideAddress : userInfo.address || ""
    ).trim();

    // Kiểm tra địa chỉ: Nếu quá sơ sài hoặc chưa hợp lệ -> Mở dialog cảnh báo khi thanh toán
    const ruleCheck = checkAddressRuleBased(currentAddress);
    if (!ruleCheck.isValid) {
      setAddressError(ruleCheck.reason);
      setAddressWarningReason(ruleCheck.reason);
      setTempAddress(currentAddress);
      setModalAddressError("");
      setShowAddressModal(true);
      return;
    }

    setIsSubmitting(true);

    // Đóng gói payload gồm thông tin đơn hàng, chi nhánh điều phối (nếu có) và danh sách sản phẩm
    const orderData = {
      order: {
        fullname: userInfo.full_name.trim() || "Khách hàng",
        email: "customer@example.com",
        phoneNumber: userInfo.phone_Number.trim(),
        address: currentAddress,
        note: "Giao hàng nhanh",
        shippingMethod: "Express",
        shippingAddress: currentAddress,
        paymentMethod: paymentMethod,
        branch: optimalFulfillment?.selectedBranch
          ? { id: optimalFulfillment.selectedBranch.id }
          : undefined,
        shippingLat: userCoords?.lat,
        shippingLng: userCoords?.lng,
        distanceKm: optimalFulfillment?.distanceKm,
      },
      orderDetails: products.map((product) => ({
        product: { id: product.productId },
        price: product.price,
        numberOfProducts: product.quantity,
        totalMoney: product.price * product.quantity,
        color: product.color,
        size: product.size,
      })),
    };

    try {
      // Gọi API POST /orders/create kèm Bearer token để tạo đơn hàng trên backend
      const response = await fetch("http://localhost:8080/orders/create", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(orderData),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        const errMsg =
          errorData?.message ||
          "Địa chỉ giao hàng quá chung chung. Vui lòng nhập chi tiết số nhà, tên đường, phường/xã!";

        if (
          errMsg.toLowerCase().includes("địa chỉ") ||
          errMsg.toLowerCase().includes("address")
        ) {
          setAddressError(errMsg);
          setAddressWarningReason(errMsg);
          setTempAddress(currentAddress);
          setModalAddressError("");
          setShowAddressModal(true);
        } else {
          alert(errMsg);
        }
        return;
      }

      const createdOrder = await response.json();
      console.log("Đơn hàng đã được tạo thành công:", createdOrder);

      // Nếu là COD: hoàn tất đơn hàng ngay lập tức
      if (paymentMethod === "COD") {
        localStorage.removeItem("cart");
        window.dispatchEvent(new Event("cartUpdated"));
        navigate("/order-confirmation");
        return;
      }

      // Nếu là QR_SANDBOX: tạo mã VietQR và hiển thị modal thanh toán
      if (paymentMethod === "QR_SANDBOX") {
        const orderId = createdOrder.id;
        const qrData = await createQrPayment(orderId);
        setQrPaymentData(qrData);
        setTimerSeconds(qrData.expiresInSeconds || 600);
        setIsPaidSuccess(false);
        setShowQrModal(true);
      }
    } catch (error: any) {
      console.error("Lỗi tạo đơn hàng:", error);
      alert(error.message || "Có lỗi xảy ra khi tạo đơn hàng. Vui lòng thử lại!");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Render giao diện thanh toán: cột trái nhập thông tin & thanh toán, cột phải tóm tắt giỏ hàng, kèm 2 modal
  return (
    <div className="checkout-container">
      {/* Pay1 - Thông tin giao hàng */}
      <div className="pay1">
        <h2>Thông tin giao hàng</h2>

        <input
          type="text"
          placeholder="Họ và tên"
          value={userInfo.full_name}
          onChange={(e) =>
            setUserInfo((prev) => ({ ...prev, full_name: e.target.value }))
          }
        />

        <input
          type="text"
          placeholder="Số điện thoại"
          value={userInfo.phone_Number}
          onChange={(e) =>
            setUserInfo((prev) => ({ ...prev, phone_Number: e.target.value }))
          }
        />

        <input
          id="checkout-address-input"
          type="text"
          placeholder="Địa chỉ giao hàng (Số nhà, tên đường, phường/xã, quận/huyện...)"
          value={userInfo.address}
          onChange={(e) => {
            setUserInfo((prev) => ({ ...prev, address: e.target.value }));
            setAddressError("");
          }}
        />

        {addressError && <p className="address-error-text">⚠️ {addressError}</p>}

        {/* Khối Điều phối Chi nhánh & Bản đồ thông minh */}
        <div className="branch-routing-section">
          <div className="branch-routing-header">
            <span className="branch-routing-title">
              🏬 Chi nhánh xuất kho & Giao hàng
            </span>
            <button
              type="button"
              className="btn-check-routing"
              onClick={() => handleCheckBranchRouting()}
              disabled={isCheckingBranch || !userInfo.address.trim()}
            >
              {isCheckingBranch ? "Đang định tuyến..." : "📍 Tìm kho gần nhất còn hàng"}
            </button>
          </div>

          {optimalFulfillment?.selectedBranch ? (
            <div
              className={`branch-optimal-card ${
                optimalFulfillment.fulfillmentStatus === "PARTIAL_STOCK"
                  ? "partial"
                  : ""
              }`}
            >
              <div className="branch-name-row">
                <span className="branch-name">
                  {optimalFulfillment.selectedBranch.name}
                </span>
                <span className="branch-distance-tag">
                  Cách bạn ~{optimalFulfillment.distanceKm} km
                </span>
              </div>
              <p className="branch-address-text">
                📍 {optimalFulfillment.selectedBranch.address}
              </p>
              <div className="branch-stock-status">
                {optimalFulfillment.fulfillmentStatus === "OPTIMAL" ? (
                  <>✅ Đủ tất cả mẫu đơn bạn đặt trong kho chi nhánh này (Giao nhanh ~30-45 phút)</>
                ) : (
                  <>⚠️ {optimalFulfillment.message}</>
                )}
              </div>

              <div className="branch-actions-row">
                <button
                  type="button"
                  className="btn-toggle-map"
                  onClick={() => setShowMiniMap(!showMiniMap)}
                >
                  {showMiniMap ? "▲ Thu nhỏ bản đồ" : "🗺️ Xem vị trí kho & lộ trình"}
                </button>
              </div>

              {showMiniMap && (
                <div className="routing-mini-map-container">
                  <StoreMap
                    branches={allBranches}
                    selectedBranchId={optimalFulfillment.selectedBranch.id}
                    userLocation={
                      userCoords
                        ? {
                            lat: userCoords.lat,
                            lng: userCoords.lng,
                            label: userInfo.address,
                          }
                        : null
                    }
                    height="280px"
                    showRouteLine={true}
                  />
                </div>
              )}
            </div>
          ) : (
            <p style={{ fontSize: "12.5px", color: "#64748b", margin: 0 }}>
              💡 Nhập địa chỉ nhận hàng để hệ thống tự động tìm cửa hàng gần bạn nhất còn đủ hàng trong kho.
            </p>
          )}
        </div>

        {/* Chọn phương thức thanh toán */}
        <div className="payment-method-section">
          <div className="payment-method-title">Phương thức thanh toán</div>
          <div className="payment-options-grid">
            <label
              className={`payment-option-label ${
                paymentMethod === "COD" ? "selected" : ""
              }`}
            >
              <input
                type="radio"
                name="paymentMethod"
                value="COD"
                checked={paymentMethod === "COD"}
                onChange={() => setPaymentMethod("COD")}
              />
              <div className="payment-option-info">
                <span className="payment-option-name">
                  🚚 Thanh toán khi nhận hàng (COD)
                </span>
                <span className="payment-option-desc">
                  Thanh toán bằng tiền mặt khi shipper giao hàng tận nơi
                </span>
              </div>
            </label>

            <label
              className={`payment-option-label ${
                paymentMethod === "QR_SANDBOX" ? "selected" : ""
              }`}
            >
              <input
                type="radio"
                name="paymentMethod"
                value="QR_SANDBOX"
                checked={paymentMethod === "QR_SANDBOX"}
                onChange={() => setPaymentMethod("QR_SANDBOX")}
              />
              <div className="payment-option-info">
                <span className="payment-option-name">
                  📱 Quét mã VietQR (Sandbox Ngân hàng / Ví MoMo)
                </span>
                <span className="payment-option-desc">
                  Quét mã QR tự động điền số tiền và nội dung chuyển khoản
                </span>
              </div>
            </label>
          </div>
        </div>

        <button
          className="checkout-btn"
          onClick={() => handleOrder()}
          disabled={isSubmitting}
        >
          {isSubmitting
            ? "Đang xử lý..."
            : paymentMethod === "QR_SANDBOX"
            ? "Tiếp tục quét mã VietQR"
            : "Đặt hàng"}
        </button>
      </div>

      {/* Pay2 - Chi tiết đơn hàng */}
      <div className="pay2">
        <h2>Đơn hàng của bạn</h2>
        {products.length === 0 ? (
          <p>Giỏ hàng trống</p>
        ) : (
          products.map((product) => (
            <div className="product" key={product.productId}>
              <div className="product-img-container">
                <img
                  src={
                    product.image.includes("null")
                      ? "https://product.hstatic.net/1000096703/product/1_48d2b0f86bcd4b398560ec83f8eccfac_small.jpg"
                      : product.image
                  }
                  alt={product.name}
                  className="product-img"
                />
                <span className="quantity-badge">{product.quantity}</span>
              </div>
              <div className="product-info">
                <p className="product-name">{product.name}</p>
                <p>
                  Size: {product.size} | Màu: {product.color}
                </p>
              </div>
              <span className="product-price">
                {(product.price * product.quantity).toLocaleString()}đ
              </span>
            </div>
          ))
        )}
        <div className="total">
          <p>Tổng cộng:</p>
          <span>{totalPrice.toLocaleString()}đ</span>
        </div>
      </div>

      {/* ========================================================
          MODAL CẢNH BÁO ĐỊA CHỈ QUÁ SƠ SÀI KHI THANH TOÁN
          ======================================================== */}
      {showAddressModal && (
        <div className="address-modal-overlay">
          <div className="address-modal-content">
            <button
              className="address-modal-close-btn"
              onClick={handleCloseAddressModal}
              title="Đóng"
            >
              ✕
            </button>

            <div className="address-modal-header">
              <div className="address-modal-icon-wrap">📍</div>
              <div>
                <h3 className="address-modal-title">Địa chỉ nhận hàng chưa đầy đủ</h3>
                <p className="address-modal-subtitle">
                  Vui lòng bổ sung địa chỉ cụ thể để đơn hàng được giao chính xác và nhanh chóng.
                </p>
              </div>
            </div>

            <div className="address-current-preview">
              <span className="address-preview-label">Địa chỉ bạn đã nhập:</span>
              <strong className="address-preview-text">
                {tempAddress ? `"${tempAddress}"` : "(Chưa có địa chỉ)"}
              </strong>
              <div className="address-preview-reason">
                ⚠️ {addressWarningReason || "Địa chỉ quá sơ sài hoặc chung chung."}
              </div>
            </div>

            <div className="address-guide-card">
              <div className="address-guide-title">
                💡 Một địa chỉ giao hàng hợp lệ cần có:
              </div>
              <ul className="address-guide-items">
                <li><strong>Số nhà, tên ngõ/ngách</strong> hoặc số phòng, tên tòa nhà</li>
                <li><strong>Tên đường / phố</strong></li>
                <li><strong>Phường / Xã</strong>, <strong>Quận / Huyện</strong></li>
                <li><strong>Tỉnh / Thành phố</strong></li>
              </ul>
            </div>

            <div className="address-modal-input-group">
              <label className="address-modal-input-label" htmlFor="modal-address-input">
                Hoàn thiện địa chỉ nhận hàng chi tiết:
              </label>
              <input
                id="modal-address-input"
                type="text"
                className={`address-modal-input ${modalAddressError ? "error" : ""}`}
                placeholder="Ví dụ: Số 18 ngõ 123 đường Cầu Giấy, P. Quan Hoa, Q. Cầu Giấy, Hà Nội"
                value={tempAddress}
                onChange={(e) => {
                  setTempAddress(e.target.value);
                  setModalAddressError("");
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleConfirmAddressInModal();
                  }
                }}
                autoFocus
              />
              {modalAddressError && (
                <div className="address-modal-error">⚠️ {modalAddressError}</div>
              )}
            </div>

            <div className="address-modal-actions">
              <button
                type="button"
                className="address-modal-btn-cancel"
                onClick={handleCloseAddressModal}
              >
                Quay lại chỉnh sửa
              </button>
              <button
                type="button"
                className="address-modal-btn-confirm"
                onClick={handleConfirmAddressInModal}
              >
                Cập nhật & Đặt hàng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          MODAL THANH TOÁN VIETQR SANDBOX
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
                🎉 Thanh toán thành công! Đang chuyển hướng...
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

export default Checkout;
