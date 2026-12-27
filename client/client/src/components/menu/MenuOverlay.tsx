// src/components/MenuOverlay.tsx
// Import React hooks, router điều hướng, jwtDecode và file CSS của menu trượt
import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {jwtDecode} from 'jwt-decode';
import './MenuOverlay.css';

// Interface mô tả thông tin danh mục sản phẩm trả về từ backend
interface Category {
  id: number;
  name: string;
  createdAt: string;
  updatedAt: string;
}

// Interface mô tả cấu trúc phản hồi API GET /categories/all
interface ApiResponse {
  message: string;
  data: Category[];
}

// Interface mô tả payload giải mã từ JWT accessToken
interface JwtPayload {
  username: string;
  // Các thuộc tính khác nếu cần
}

// Props điều khiển trạng thái mở/đóng menu overlay
interface MenuOverlayProps {
  isOpen: boolean;
  onClose: () => void;
}

const MenuOverlay: React.FC<MenuOverlayProps> = ({ isOpen, onClose }) => {
  // State lưu danh sách danh mục và tên người dùng hiện tại (nếu đã đăng nhập)
  const [categories, setCategories] = useState<Category[]>([]);
  const [username, setUsername] = useState<string | null>(null);
  const navigate = useNavigate();

  // Gọi API GET /categories/all lấy toàn bộ danh mục từ backend khi component mount
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const response = await fetch('http://localhost:8080/categories/all');
        if (!response.ok) {
          throw new Error('Lỗi khi fetch danh mục');
        }
        const json: ApiResponse = await response.json();
        setCategories(json.data);
      } catch (error) {
        console.error('Error fetching categories:', error);
      }
    };

    fetchCategories();
  }, []);

  // Đọc accessToken từ localStorage và giải mã JWT bằng jwt-decode để lấy username hiển thị
  useEffect(() => {
    const token = localStorage.getItem('accessToken');
    if (token) {
      try {
        const decoded = jwtDecode<JwtPayload>(token);
        setUsername(decoded.username || null);
      } catch (error) {
        console.error('Error decoding token:', error);
        setUsername(null);
      }
    } else {
      setUsername(null);
    }
  }, []);

  // Handler cho nút đăng nhập: đóng menu và điều hướng sang /login
  const handleLogin = () => {
    onClose();
    navigate('/login');
  };

  // Render lớp nền mờ khi mở menu và thanh ngăn trượt chứa danh mục cùng thông tin tài khoản
  return (
    <>
      {isOpen && <div className="menu-overlay-bg" onClick={onClose}></div>}

      <div className={`menu-overlay ${isOpen ? 'menu-overlay--open' : ''}`}>
        {/* Tiêu đề MENU và nút đóng */}
        <div className="menu-overlay-header">
          <h3>MENU</h3>
          <button className="menu-close-btn" onClick={onClose}>
            ×
          </button>
        </div>
        {/* Danh sách các danh mục sản phẩm dẫn tới trang lọc theo danh mục */}
        <ul className="menu-list">
          {categories.length > 0 ? (
            categories.map((category) => (
              <li key={category.id}>
                <Link
                  to={`/danh-muc/${encodeURIComponent(category.name)}`}
                  onClick={onClose}
                >
                  {category.name}
                </Link>
              </li>
            ))
          ) : (
            <li>Không có danh mục</li>
          )}
        </ul>
        {/* Phần hiển thị user */}
        <div className="menu-user">
          {username ? (
            <>
              <span className="user-icon">
                <img
                  src="https://png.pngtree.com/png-clipart/20200701/original/pngtree-black-default-avatar-png-image_5407174.jpg"
                  alt="User"
                />
              </span>
              <span className="user-name">{username}</span>
            </>
          ) : (
            <button className="btn" onClick={handleLogin}>
              Đăng nhập
            </button>
          )}
        </div>
      </div>
    </>
  );
};

export default MenuOverlay;
