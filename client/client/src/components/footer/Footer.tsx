// Import React hooks, Link điều hướng, icon mạng xã hội, component bản đồ và service lấy chi nhánh từ backend
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faFacebookF, faGoogle, faInstagram, faTiktok } from '@fortawesome/free-brands-svg-icons';
import './Footer.css';
import StoreMap from '../map/StoreMap';
import { Branch, fetchActiveBranches } from '../../service/apiService';

const Footer: React.FC = () => {
  // State lưu danh sách chi nhánh đang hoạt động, trạng thái bật/tắt bản đồ và chi nhánh đang chọn
  const [branches, setBranches] = useState<Branch[]>([]);
  const [showFooterMap, setShowFooterMap] = useState<boolean>(false);
  const [selectedBranchId, setSelectedBranchId] = useState<number | null>(1);

  // Gọi API backend lấy danh sách chi nhánh hoạt động qua fetchActiveBranches khi component mount
  useEffect(() => {
    fetchActiveBranches().then((data) => {
      setBranches(data);
      if (data.length > 0) {
        setSelectedBranchId(data[0].id);
      }
    });
  }, []);

  // Render footer gồm 4 cột thông tin, khối bản đồ chi nhánh mở rộng và dòng bản quyền
  return (
    <footer className="footer" id="contact">
      <div className="container footer-container">
        {/* Cột 1: KENTA VN */}
        <div className="footer-column">
          <h3>KENTA VN</h3>
          <ul>
            <li>Giới thiệu thương hiệu</li>
            <li>Kiểm tra đơn hàng</li>
            <li>Cách chọn size</li>
            <li>
              <Link to="/stores" className="footer-store-link">
                📍 Hệ thống cửa hàng (2 cơ sở)
              </Link>
            </li>
            <li>Câu hỏi thường gặp</li>
            <li>Hướng dẫn bảo quản</li>
          </ul>
        </div>

        {/* Cột 2: CHÍNH SÁCH */}
        <div className="footer-column">
          <h3>CHÍNH SÁCH</h3>
          <ul>
            <li>Hướng dẫn mua hàng</li>
            <li>Khách hàng thân thiết</li>
            <li>Chính sách đổi hàng (7 ngày)</li>
            <li>Chính sách bảo mật</li>
            <li>Chính sách vận chuyển & COD</li>
            <li>Điều khoản dịch vụ</li>
          </ul>
        </div>

        {/* Cột 3: KẾT NỐI VỚI KENTA */}
        <div className="footer-column">
          <h3>KẾT NỐI VỚI KENTA</h3>
          <div className="social-icons">
            <a href="https://facebook.com" target="_blank" rel="noreferrer" aria-label="Facebook">
              <FontAwesomeIcon icon={faFacebookF} />
            </a>
            <a href="https://google.com" target="_blank" rel="noreferrer" aria-label="Google">
              <FontAwesomeIcon icon={faGoogle} />
            </a>
            <a href="https://instagram.com" target="_blank" rel="noreferrer" aria-label="Instagram">
              <FontAwesomeIcon icon={faInstagram} />
            </a>
            <a href="https://tiktok.com" target="_blank" rel="noreferrer" aria-label="TikTok">
              <FontAwesomeIcon icon={faTiktok} />
            </a>
          </div>
          <div className="certification">
            <img
              className="bo-cong-thuong"
              src="https://file.hara.vn/1000114117/file/logo-bct_5a0bbf4fb2d34c3e88c04df41ad38dc9.png"
              alt="Bộ Công Thương"
            />
            <img
              src="https://images.dmca.com/Badges/dmca-badge-w100-5x1-05.png?ID=3c16119b-6bba-4606-bdd5-9b9ab9a95a18"
              alt="DMCA Protected"
            />
          </div>
        </div>

        {/* Cột 4: HỆ THỐNG 2 CỬA HÀNG */}
        <div className="footer-column footer-stores-column">
          <h3>HỆ THỐNG CỬA HÀNG (HÀ NỘI)</h3>
          <div className="footer-branch-list">
            <div className="footer-branch-item">
              <span className="branch-tag">Cơ sở 1 - Hai Bà Trưng</span>
              <p className="branch-addr">📍 164 Lê Thanh Nghị, P. Đồng Tâm, Q. Hai Bà Trưng, Hà Nội</p>
              <p className="branch-tel">📞 Hotline: <strong>024 3869 1234</strong></p>
            </div>

            <div className="footer-branch-item">
              <span className="branch-tag">Cơ sở 2 - Gia Lâm</span>
              <p className="branch-addr">📍 Khu đô thị Đặng Xá, X. Đặng Xá, H. Gia Lâm, Hà Nội</p>
              <p className="branch-tel">📞 Hotline: <strong>024 3875 5678</strong></p>
            </div>

            <p className="footer-open-time">⏰ Giờ mở cửa: 08:30 - 21:30 (Cả tuần)</p>
            <p className="footer-email">✉️ Mail: support@kenta.vn</p>
          </div>

          <div className="footer-map-toggle-bar">
            <button
              type="button"
              className="btn-footer-toggle-map"
              onClick={() => setShowFooterMap(!showFooterMap)}
            >
              {showFooterMap ? '▲ Thu nhỏ bản đồ' : '🗺️ Mở Bản Đồ 2 Chi Nhánh'}
            </button>
            <Link to="/stores" className="btn-footer-locator">
              Định vị cửa hàng ↗
            </Link>
          </div>
        </div>
      </div>

      {/* KHỐI BẢN ĐỒ CHI NHÁNH TẠI FOOTER (KHI MỞ) */}
      {showFooterMap && (
        <div className="container footer-map-section">
          <div className="footer-map-card">
            <div className="footer-map-header">
              <h4>Bản Đồ 2 Cửa Hàng Kenta Men Clothes Tại Hà Nội</h4>
              <p>Nhấp vào từng ghim để xem địa chỉ chi tiết hoặc nhận chỉ đường Google Maps</p>
            </div>
            <StoreMap
              branches={branches}
              selectedBranchId={selectedBranchId}
              height="340px"
              onSelectBranch={(b) => setSelectedBranchId(b.id)}
              showRouteLine={false}
            />
          </div>
        </div>
      )}

      <div className="footer-copy">
        <p>Copyright © {new Date().getFullYear()} KENTA MEN CLOTHES - 164 Lê Thanh Nghị & KĐT Đặng Xá, Hà Nội.</p>
      </div>
    </footer>
  );
};

export default Footer;
