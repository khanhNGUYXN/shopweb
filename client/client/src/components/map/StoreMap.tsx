// Import React hooks, thư viện bản đồ Leaflet, CSS và kiểu dữ liệu Branch từ apiService
import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import './StoreMap.css';
import { Branch } from '../../service/apiService';

// Props cấu hình cho bản đồ chi nhánh cửa hàng và định vị khách hàng
interface StoreMapProps {
  branches: Branch[];
  selectedBranchId?: number | null;
  userLocation?: { lat: number; lng: number; label?: string } | null;
  height?: string;
  onSelectBranch?: (branch: Branch) => void;
  showRouteLine?: boolean;
}

// Tạo icon SVG cho chi nhánh (màu cam/đỏ thương hiệu Kenta Men Clothes)
const createStoreIcon = (isSelected: boolean) => {
  return L.divIcon({
    className: 'custom-leaflet-marker',
    html: `
      <div class="store-marker-pin ${isSelected ? 'selected' : ''}">
        <span class="marker-icon">🏬</span>
      </div>
    `,
    iconSize: [36, 42],
    iconAnchor: [18, 42],
    popupAnchor: [0, -38],
  });
};

// Tạo icon SVG cho vị trí của khách hàng (màu xanh dương)
const createUserIcon = () => {
  return L.divIcon({
    className: 'custom-leaflet-marker',
    html: `
      <div class="user-marker-pin">
        <span class="user-pulse"></span>
        <span class="marker-icon">📍</span>
      </div>
    `,
    iconSize: [36, 42],
    iconAnchor: [18, 42],
    popupAnchor: [0, -38],
  });
};

const StoreMap: React.FC<StoreMapProps> = ({
  branches,
  selectedBranchId,
  userLocation,
  height = '420px',
  onSelectBranch,
  showRouteLine = true,
}) => {
  // Ref tham chiếu đến thẻ DOM chứa bản đồ, instance Leaflet Map và nhóm layer chứa marker/polyline
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  // Khởi tạo bản đồ Leaflet và cập nhật marker chi nhánh, vị trí người dùng cùng đường nối khi props thay đổi
  useEffect(() => {
    if (!mapContainerRef.current) return;

    // Khởi tạo bản đồ nếu chưa có
    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current, {
        center: [21.015, 105.89], // Trung tâm giữa Hai Bà Trưng và Gia Lâm
        zoom: 12,
        scrollWheelZoom: true,
      });

      // Lớp nền OpenStreetMap tiêu chuẩn
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19,
      }).addTo(map);

      const layerGroup = L.layerGroup().addTo(map);
      layerGroupRef.current = layerGroup;
      mapInstanceRef.current = map;
    }

    const map = mapInstanceRef.current;
    const layerGroup = layerGroupRef.current;
    if (!map || !layerGroup) return;

    // Xóa marker cũ trước khi vẽ lại
    layerGroup.clearLayers();

    const bounds = L.latLngBounds([]);

    // 1. Thêm các Marker Chi nhánh
    branches.forEach((branch) => {
      const isSelected = selectedBranchId === branch.id;
      const marker = L.marker([branch.latitude, branch.longitude], {
        icon: createStoreIcon(isSelected),
      });

      const popupContent = `
        <div class="store-popup-card">
          <h4>${branch.name}</h4>
          <p class="store-address">📍 ${branch.address}</p>
          <p class="store-phone">📞 Hotline: <strong>${branch.phoneNumber}</strong></p>
          <div class="popup-actions">
            <a href="https://www.google.com/maps/dir/?api=1&destination=${branch.latitude},${branch.longitude}" 
               target="_blank" rel="noopener noreferrer" class="popup-btn-direction">
              Chỉ đường Google Maps ↗
            </a>
          </div>
        </div>
      `;

      marker.bindPopup(popupContent);

      marker.on('click', () => {
        if (onSelectBranch) {
          onSelectBranch(branch);
        }
      });

      marker.addTo(layerGroup);
      bounds.extend([branch.latitude, branch.longitude]);

      if (isSelected) {
        marker.openPopup();
      }
    });

    // 2. Thêm Marker Vị trí Khách hàng nếu có
    if (userLocation && userLocation.lat && userLocation.lng) {
      const userMarker = L.marker([userLocation.lat, userLocation.lng], {
        icon: createUserIcon(),
      });

      userMarker.bindPopup(`
        <div class="store-popup-card user-location-popup">
          <h4>Vị trí nhận hàng của bạn</h4>
          <p>${userLocation.label || 'Vị trí đã định vị'}</p>
        </div>
      `);

      userMarker.addTo(layerGroup);
      bounds.extend([userLocation.lat, userLocation.lng]);

      // 3. Vẽ đường nối (Polyline) từ vị trí khách tới chi nhánh được chọn
      if (showRouteLine && selectedBranchId) {
        const targetBranch = branches.find((b) => b.id === selectedBranchId);
        if (targetBranch) {
          const latlngs: L.LatLngExpression[] = [
            [userLocation.lat, userLocation.lng],
            [targetBranch.latitude, targetBranch.longitude],
          ];

          const polyline = L.polyline(latlngs, {
            color: '#e65100',
            weight: 3,
            dashArray: '8, 8',
            opacity: 0.85,
          });

          polyline.addTo(layerGroup);
        }
      }
    }

    // Điều chỉnh khung hình vừa vặn tất cả các điểm
    if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 14 });
    }

    // Resize map sau khi mount
    setTimeout(() => {
      map.invalidateSize();
    }, 200);
  }, [branches, selectedBranchId, userLocation, showRouteLine, onSelectBranch]);

  // Render khung bản đồ tương tác kèm chú giải ký hiệu chi nhánh và vị trí người dùng
  return (
    <div className="store-map-wrapper" style={{ height }}>
      <div ref={mapContainerRef} className="store-map-container" />
      <div className="store-map-legend">
        <span className="legend-item"><span className="legend-dot store"></span> Chi nhánh Kenta</span>
        {userLocation && <span className="legend-item"><span className="legend-dot user"></span> Vị trí của bạn</span>}
      </div>
    </div>
  );
};

export default StoreMap;
