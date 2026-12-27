// Import React hooks, điều hướng router, axios gọi API tìm kiếm và CSS
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios, { AxiosError } from 'axios';
import './SearchOverlay.css';

// Props nhận callback đóng overlay tìm kiếm
interface SearchOverlayProps {
  onClose: () => void;
}

// Interface mô tả sản phẩm trả về từ API tìm kiếm
interface Product {
  id: number;
  name: string;
  price: number;
  thumbnail: string;
}

const SearchOverlay: React.FC<SearchOverlayProps> = ({ onClose }) => {
  // State hiệu ứng đóng, từ khóa tìm kiếm, kết quả trả về, trạng thái tải và thông báo lỗi
  const [isClosing, setIsClosing] = useState(false);
  const [query, setQuery] = useState<string>('');
  const [results, setResults] = useState<Product[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const navigate = useNavigate(); // Hook điều hướng

  // Handler kích hoạt animation đóng overlay
  const handleClose = () => {
    setIsClosing(true);
  };

  // Handler gọi onClose sau khi animation trượt ra hoàn tất
  const handleAnimationEnd = () => {
    if (isClosing) {
      onClose();
    }
  };

  // Handler cập nhật từ khóa tìm kiếm khi người dùng nhập
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setQuery(e.target.value);
  };

  // Debounce 1 giây sau khi gõ rồi gọi API GET /products/search?name=... để tìm sản phẩm trên backend
  useEffect(() => {
    if (query.trim() === '') {
      setResults([]);
      setError('');
      return;
    }
    const delayDebounceFn = setTimeout(() => {
      setLoading(true);
      setError('');
      // Gửi request GET kèm query param name lên backend và xử lý response/lỗi 404
      axios
        .get('http://localhost:8080/products/search', {
          params: { name: query }
        })
        .then((response) => {
          setResults(response.data.data.content);
          setLoading(false);
        })
        .catch((err: AxiosError) => {
          if (err.response && err.response.status === 404) {
            setError('Không tìm thấy sản phẩm');
            setResults([]);
          } else {
            setError('Lỗi khi tìm kiếm sản phẩm');
          }
          setLoading(false);
        });
    }, 1000);

    return () => clearTimeout(delayDebounceFn);
  }, [query]);

  // Handler đóng overlay và chuyển hướng sang trang chi tiết sản phẩm được chọn
  const handleProductClick = (id: number) => {
    onClose(); 
    setTimeout(() => navigate(`/product/${id}`), 300);
  };

  // Render nền mờ và ngăn trượt tìm kiếm bên phải cùng danh sách kết quả
  return (
    <div
      className={`search-overlay ${isClosing ? 'closing' : ''}`}
      onClick={handleClose}
      onAnimationEnd={handleAnimationEnd}
    >
      {/* Ngăn click bên trong hộp thoại làm đóng overlay */}
      <div
        className={`search-content ${isClosing ? 'slide-out' : 'slide-in'}`}
        onClick={(e) => e.stopPropagation()}
      >
        <button className="close-btn" onClick={handleClose}>
          ×
        </button>
        <h3>TÌM KIẾM</h3>
        {/* Ô nhập từ khóa tìm kiếm */}
        <div className="search-box">
          <input
            type="text"
            placeholder="Tìm kiếm sản phẩm..."
            autoFocus
            onChange={handleInputChange}
          />
        </div>
        {/* Hiển thị trạng thái đang tìm, lỗi hoặc danh sách sản phẩm khớp từ khóa */}
        {loading && <p>Đang tìm kiếm...</p>}
        {error && <p className="error">{error}</p>}
        {results.length > 0 && (
          <div className="search-results">
            {results.map((item) => (
              <div
                key={item.id}
                className="cart-item"
                onClick={() => handleProductClick(item.id)} // Điều hướng khi bấm
                style={{ cursor: 'pointer' }} // Hiệu ứng con trỏ chuột
              >
                <div className="item-left">
                  <img src={`http://localhost:8080${item.thumbnail}`} alt={item.name} className="item-image" />
                </div>
                <div className="item-right">
                  <div className="item-header">
                    <span className="item-name">{item.name}</span>
                  </div>
                  <div className="item-info">
                    <span className="item-price">{item.price.toLocaleString()}₫</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default SearchOverlay;
