// Import React, hook điều hướng Router và CSS trang xác nhận đơn hàng
import React from "react";
import { useNavigate } from "react-router-dom";
import "./order-confirmation.css";

// Component hiển thị thông báo đặt hàng thành công
const OrderConfirmation: React.FC = () => {
  const navigate = useNavigate();

  // Xử lý sự kiện nhấn nút quay về trang chủ để tiếp tục mua sắm
  const handleContinueShopping = () => {
    // Chuyển hướng về trang chủ hoặc trang danh sách sản phẩm
    navigate("/");
  };

  // Render giao diện xác nhận đặt hàng thành công
  return (
    <div className="order-confirmation-container">
      <h1>Đặt hàng thành công!</h1>
      <p>Cảm ơn bạn đã mua hàng. Đơn hàng của bạn đang được xử lý.</p>
      <button className="continue-shopping-btn" onClick={handleContinueShopping}>
        Tiếp tục mua hàng
      </button>
    </div>
  );
};

export default OrderConfirmation;
