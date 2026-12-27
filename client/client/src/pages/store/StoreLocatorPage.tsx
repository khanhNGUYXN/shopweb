// Import React hooks, hàm lấy danh sách chi nhánh từ API, component bản đồ và CSS
import React, { useEffect, useState } from 'react';
import { Branch, fetchActiveBranches } from '../../service/apiService';
import StoreMap from '../../components/map/StoreMap';
import './StoreLocatorPage.css';

const StoreLocatorPage: React.FC = () => {
  // States lưu danh sách chi nhánh, chi nhánh đang chọn, vị trí người dùng và khoảng cách tính được
  const [branches, setBranches] = useState<Branch[]>([]);
  const [selectedBranchId, setSelectedBranchId] = useState<number | null>(1);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number; label?: string } | null>(null);
  const [locating, setLocating] = useState<boolean>(false);
  const [locationError, setLocationError] = useState<string>('');
  const [calculatedDistances, setCalculatedDistances] = useState<{ [branchId: number]: number }>({});

  // Gọi API backend lấy danh sách các chi nhánh đang hoạt động khi component mount
  useEffect(() => {
    fetchActiveBranches().then((data) => {
      setBranches(data);
      if (data.length > 0) {
        setSelectedBranchId(data[0].id);
      }
    });
  }, []);

  // Tính khoảng cách Haversine ở client
  const calculateHaversine = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const R = 6371; // km
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return Math.round(R * c * 10) / 10;
  };

  // Định vị vị trí hiện tại qua GPS trình duyệt (hoặc fallback vị trí mẫu) để tìm chi nhánh gần nhất
  const handleFindNearest = () => {
    if (!navigator.geolocation) {
      setLocationError('Trình duyệt của bạn không hỗ trợ định vị GPS.');
      return;
    }

    setLocating(true);
    setLocationError('');

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const userLat = pos.coords.latitude;
        const userLng = pos.coords.longitude;
        setUserLocation({
          lat: userLat,
          lng: userLng,
          label: 'Vị trí hiện tại của bạn',
        });

        // Tính khoảng cách đến các chi nhánh
        const distances: { [id: number]: number } = {};
        let minDistance = Infinity;
        let nearestId = 1;

        branches.forEach((b) => {
          const dist = calculateHaversine(userLat, userLng, b.latitude, b.longitude);
          distances[b.id] = dist;
          if (dist < minDistance) {
            minDistance = dist;
            nearestId = b.id;
          }
        });

        setCalculatedDistances(distances);
        setSelectedBranchId(nearestId);
        setLocating(false);
      },
      (err) => {
        console.warn('Lỗi định vị:', err);
        // Fallback mô phỏng định vị tại quận Hai Bà Trưng (ví dụ: Bách Khoa)
        const mockLat = 21.0045;
        const mockLng = 105.8445;
        setUserLocation({
          lat: mockLat,
          lng: mockLng,
          label: 'Vị trí ước tính (Gần ĐH Bách Khoa)',
        });
        const distances: { [id: number]: number } = {};
        branches.forEach((b) => {
          distances[b.id] = calculateHaversine(mockLat, mockLng, b.latitude, b.longitude);
        });
        setCalculatedDistances(distances);
        setSelectedBranchId(1);
        setLocationError('Không thể lấy GPS thực tế (dùng vị trí trung tâm Hai Bà Trưng)');
        setLocating(false);
      },
      { timeout: 7000 }
    );
  };

  // Render tiêu đề, nút định vị, danh sách chi nhánh bên trái và bản đồ tương tác bên phải
  return (
    <div className="store-locator-page">
      <div className="locator-header">
        <h1>Hệ Thống Cửa Hàng Kenta Men Clothes</h1>
        <p>Tìm chi nhánh gần bạn nhất để mua sắm trực tiếp hoặc giao hàng hỏa tốc trong 30-45 phút</p>
      </div>

      <div className="locator-actions">
        <button
          className="btn-locate-me"
          onClick={handleFindNearest}
          disabled={locating}
        >
          {locating ? '📡 Đang tìm vị trí...' : '📍 Tìm cửa hàng gần tôi nhất'}
        </button>
        {locationError && <span className="location-error-badge">{locationError}</span>}
      </div>

      <div className="locator-content-grid">
        {/* Cột danh sách cửa hàng */}
        <div className="store-list-column">
          <h2>Danh sách Chi nhánh ({branches.length})</h2>
          <div className="store-cards">
            {branches.map((b) => {
              const isSelected = selectedBranchId === b.id;
              const distance = calculatedDistances[b.id];

              return (
                <div
                  key={b.id}
                  className={`store-card ${isSelected ? 'active' : ''}`}
                  onClick={() => setSelectedBranchId(b.id)}
                >
                  <div className="store-card-header">
                    <h3>{b.name}</h3>
                    {distance !== undefined && (
                      <span className="distance-badge">
                        Cách bạn {distance} km
                      </span>
                    )}
                  </div>
                  <p className="store-address">📍 {b.address}</p>
                  <p className="store-phone">📞 Hotline: <strong>{b.phoneNumber}</strong></p>
                  <div className="store-meta">
                    <span className="open-hours">⏰ Giờ mở cửa: 08:30 - 21:30 (Cả tuần)</span>
                    <span className="stock-status">📦 Có sẵn hàng & Kho xuất online</span>
                  </div>
                  <div className="store-card-actions">
                    <a
                      href={`https://www.google.com/maps/dir/?api=1&destination=${b.latitude},${b.longitude}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-direction"
                      onClick={(e) => e.stopPropagation()}
                    >
                      Chỉ đường ↗
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Cột Bản đồ tương tác */}
        <div className="store-map-column">
          <StoreMap
            branches={branches}
            selectedBranchId={selectedBranchId}
            userLocation={userLocation}
            height="560px"
            onSelectBranch={(b) => setSelectedBranchId(b.id)}
            showRouteLine={true}
          />
        </div>
      </div>
    </div>
  );
};

export default StoreLocatorPage;
