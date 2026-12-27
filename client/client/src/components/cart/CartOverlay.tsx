// Import React hooks, useNavigate điều hướng và CSS của overlay giỏ hàng
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import './CartOverlay.css';

// Interface mô tả một sản phẩm lưu trong giỏ hàng localStorage
interface Product {
  productId: number;
  name: string;
  image: string;
  size: string;
  color: string;
  quantity: number;
  price: number;
}

// Props truyền vào CartOverlay gồm callback đóng overlay và danh sách sản phẩm tùy chọn
interface CartOverlayProps {
  onClose: () => void;
  // Nếu muốn lấy từ props, bạn có thể giữ nguyên
  products?: Product[];
  
}

const CartOverlay: React.FC<CartOverlayProps> = ({ onClose, products = [] }) => {
  // Hook điều hướng và state quản lý hiệu ứng đóng cùng danh sách sản phẩm trong giỏ
  const navigate = useNavigate(); 
  const [isClosing, setIsClosing] = useState(false);
  const [cartItems, setCartItems] = useState<Product[]>(products);

  // Đồng bộ danh sách sản phẩm giỏ hàng từ localStorage mỗi khi mở overlay
  useEffect(() => {
    // Khi mở overlay, cập nhật giỏ hàng từ localStorage
    const storedCart = JSON.parse(localStorage.getItem('cart') || '[]');
    setCartItems(storedCart);
  }, []);

  // Handler kích hoạt animation trượt ra trước khi đóng hẳn overlay
  const handleClose = () => {
    setIsClosing(true);
  };

  // Handler gọi onClose sau khi animation đóng kết thúc
  const handleAnimationEnd = () => {
    if (isClosing) {
      onClose();
    }
  };

  // Tính tổng tiền
  const totalPrice = cartItems.reduce(
    (total, product) => total + product.price * product.quantity,
    0
  );

    // Base URL cho ảnh (tiền tố cho URL ảnh từ API)
    const imageBaseUrl = 'http://localhost:8080';

  // Handler xóa sản phẩm khỏi giỏ hàng theo productId + size + color, lưu localStorage và phát sự kiện cập nhật Header
  const handleRemoveItem = (productId: number, size: string, color: string) => {
    const updatedCart = cartItems.filter(
      (item) =>
        !(item.productId === productId && item.size === size && item.color === color)
    );
    setCartItems(updatedCart);
    localStorage.setItem('cart', JSON.stringify(updatedCart));
    // Cập nhật lại số lượng ở Header
    window.dispatchEvent(new Event('cartUpdated'));
  };

  // Handler đóng overlay và chuyển sang trang giỏ hàng đầy đủ (/cart)
  const handleViewCart = () => {
    onClose(); 
    navigate('/cart'); // Chuyển hướng đến trang /cart
  };

  // Handler đóng overlay và chuyển sang trang thanh toán (/checkout)
  const handleCheckout = () => {
    onClose(); 
    setTimeout(() => navigate('/checkout'), 300); 
  };

  // Render lớp phủ nền mờ và ngăn trượt giỏ hàng bên phải
  return (
    <div
      className={`cart-overlay ${isClosing ? 'closing' : ''}`}
      onClick={handleClose}
      onAnimationEnd={handleAnimationEnd}
    >
      {/* Ngăn chặn click lan ra nền làm đóng nhầm overlay */}
      <div
        className={`cart-content ${isClosing ? 'slide-out' : 'slide-in'}`}
        onClick={(e) => e.stopPropagation()}
      >
        <button className="close-btn" onClick={handleClose}>×</button>
        <h3>GIỎ HÀNG</h3>

        {/* Danh sách các sản phẩm hiện có trong giỏ hàng */}
        <div className="cart-list">
          {cartItems.length === 0 ? (
            <p>Giỏ hàng trống.</p>
          ) : (
            cartItems.map((item, index) => (
              <div key={`${item.productId}-${item.size || 'no-size'}-${item.color || 'no-color'}-${index}`} className="cart-item">
                <div className="item-left">
                  <img src={`${item.image}`} alt={item.name} className="item-image" />
                </div>
                <div className="item-right">
                  <div className="item-header">
                    <span className="item-name">{item.name}</span>
                    <button className="remove-btn" onClick={() => handleRemoveItem(item.productId, item.size, item.color)}>x</button>
                  </div>
                  <div className="item-variant">
                    {item.size} / {item.color}
                  </div>
                  <div className="item-info">
                    <div className="quantity-box">
                      <input type="number" min="1" value={item.quantity} readOnly />
                    </div>
                    <span className="item-price">
                      {(item.price * item.quantity).toLocaleString()}₫
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Khối tổng tiền tạm tính và hai nút Xem giỏ hàng / Thanh toán */}
        <div className="cart-summary">
          <hr />
          <div className="total-line">
            <span>TỔNG TIỀN:</span>
            <span>{totalPrice.toLocaleString()}₫</span>
          </div>
          <div className="cart-actions">
            <button className="view-cart-btn" onClick={handleViewCart}>XEM GIỎ HÀNG</button>
            <button className="checkout-btn" onClick={handleCheckout}>THANH TOÁN</button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CartOverlay;
