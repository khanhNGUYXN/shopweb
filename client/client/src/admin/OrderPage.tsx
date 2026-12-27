// Import React hooks, axios gọi API đơn hàng và CSS Module
import React, { useState, useEffect } from 'react';
import axios from 'axios';
import styles from './OrderPage.module.css';

// Hằng số ánh xạ các mã trạng thái đơn hàng từ backend
const ORDER_STATUS = {
  PENDING: 1,
  PICKED_UP: 2,
  IN_TRANSIT: 3,
  DELIVERED: 4,
  CANCELED: 5,
};

// Các interface định nghĩa cấu trúc Sản phẩm, Chi tiết đơn hàng và Đơn hàng
interface Product {
  id: number;
  name: string;
  price: number;
  imageUrl: string;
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

interface Order {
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
  user: {
    id: number;
    username: string;
  };
  branch?: {
    id: number;
    name: string;
    address: string;
  };
  distanceKm?: number;
  orderDetails: OrderDetail[];
}

const OrderPage: React.FC = () => {
  // State lưu danh sách đơn hàng, trạng thái tải/lỗi, từ khóa username, token và trạng thái chọn theo từng đơn
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>('');
  const [username, setUsername] = useState<string>('');
  const [token, setToken] = useState<string>('');
  const [selectedStatuses, setSelectedStatuses] = useState<{ [key: number]: number }>({});

  // Lấy accessToken từ localStorage khi component khởi tạo
  useEffect(() => {
    const storedToken = localStorage.getItem('accessToken') || '';
    setToken(storedToken);
  }, []);

  // Đồng bộ map trạng thái dropdown (selectedStatuses) mỗi khi danh sách orders thay đổi
  useEffect(() => {
    const statuses: { [key: number]: number } = {};
    orders.forEach(order => {
      statuses[order.id] = order.status;
    });
    setSelectedStatuses(statuses);
  }, [orders]);

  // Tự động gọi API lấy TẤT CẢ đơn hàng khi vào trang hoặc khi token sẵn sàng
  useEffect(() => {
    fetchAllOrders();
  }, [token]);

  // Gọi API GET /orders/all (kèm Bearer token) để tải toàn bộ danh sách đơn hàng
  const fetchAllOrders = () => {
    setLoading(true);
    axios
      .get('http://localhost:8080/orders/all', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      })
      .then((response) => {
        setOrders(response.data);
        setLoading(false);
      })
      .catch((error) => {
        console.error('Lỗi khi tải tất cả đơn hàng:', error);
        setError('Lỗi khi tải dữ liệu đơn hàng');
        setLoading(false);
      });
  };

  // Hàm tìm kiếm đơn hàng theo username qua API GET /orders/by-user/{username}
  const handleSearch = () => {
    if (!username.trim()) {
      fetchAllOrders(); // Nếu ô input trống, load lại tất cả
      return;
    }

    setLoading(true);
    axios
      .get(`http://localhost:8080/orders/by-user/${username}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      })
      .then((response) => {
        setOrders(response.data);
        setLoading(false);
      })
      .catch((error) => {
        console.error('Lỗi khi tìm kiếm đơn hàng:', error);
        setError('Không tìm thấy đơn hàng cho user này');
        setLoading(false);
      });
  };

  // Cập nhật trạng thái đơn hàng qua API PUT /orders/{orderId}/status với payload { newStatus }
  const handleUpdateStatus = (orderId: number) => {
    const newStatus = selectedStatuses[orderId];
    axios
      .put(
        `http://localhost:8080/orders/${orderId}/status`,
        { newStatus: newStatus },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      )
      .then((response) => {
        const updatedOrders = orders.map((order) =>
          order.id === orderId ? { ...order, status: newStatus } : order
        );
        setOrders(updatedOrders);
        alert("Cập nhật trạng thái thành công!");
      })
      .catch((error) => {
        console.error("Lỗi khi thay đổi trạng thái đơn hàng:", error);
        alert("Có lỗi xảy ra khi cập nhật trạng thái!");
      });
  };

  // Phân tách danh sách đơn hàng đang xử lý và đơn hàng đã hủy
  const ordersInProgress = orders.filter(order => order.status !== ORDER_STATUS.CANCELED);
  const canceledOrders = orders.filter(order => order.status === ORDER_STATUS.CANCELED);

  // Hiển thị trạng thái đang tải hoặc lỗi nếu chưa có dữ liệu đơn hàng
  if (loading && orders.length === 0) {
    return <div className={styles.loader}>Đang tải dữ liệu...</div>;
  }

  if (error && orders.length === 0) {
    return <div className={styles.error}>{error}</div>;
  }

  // Render giao diện quản lý đơn hàng gồm thanh tìm kiếm, bảng đơn đang xử lý và bảng đơn đã hủy
  return (
    <div className={styles.container}>
      <div className={styles.content}>
        <h2>Quản Lý Đơn Hàng</h2>

        {/* Thanh tìm kiếm người dùng */}
        <div className={styles.searchBar}>
          <input
            type="text"
            placeholder="Nhập tên người dùng để lọc..."
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className={styles.searchInput}
          />
          <button onClick={handleSearch} className={styles.searchButton}>
            Tìm kiếm
          </button>
          <button onClick={fetchAllOrders} className={styles.searchButton} style={{ marginLeft: '8px', backgroundColor: '#666' }}>
            Tất cả
          </button>
        </div>

        {/* Đơn hàng đang xử lý */}
        <div>
          <h3>Đơn Hàng Đang Xử Lý</h3>
          <table>
            <thead>
              <tr>
                <th>ID Đơn Hàng</th>
                <th>Người Dùng</th>
                <th>Sản Phẩm</th>
                <th>Tổng Giá</th>
                <th>Trạng Thái</th>
                <th>Hành Động</th>
              </tr>
            </thead>
            <tbody>
              {ordersInProgress.map((order) => (
                <tr key={order.id}>
                  <td>{order.id}</td>
                  <td>
                    <strong>{order.fullname}</strong> ({order.user?.username})
                    {order.branch && (
                      <div style={{ marginTop: '5px', fontSize: '11.5px', color: '#166534', background: '#f0fdf4', padding: '3px 6px', borderRadius: '4px', border: '1px solid #bbf7d0' }}>
                        🏬 <strong>{order.branch.name}</strong>
                        {order.distanceKm !== undefined && order.distanceKm !== null && (
                          <span> (Cách {order.distanceKm} km)</span>
                        )}
                      </div>
                    )}
                  </td>
                  <td>
                    {order.orderDetails && order.orderDetails.map((detail) => (
                      <div key={detail.id}>
                        {detail.product?.name} - {detail.color} - {detail.size} - {detail.totalMoney} VND
                      </div>
                    ))}
                  </td>
                  <td>
                    {order.totalMoney} VND
                    <div style={{ fontSize: '11px', color: '#6b7280', marginTop: '4px' }}>
                      {order.paymentMethod === 'QR_SANDBOX' ? '📱 VietQR' : '🚚 COD'}
                    </div>
                    <span
                      style={{
                        display: 'inline-block',
                        fontSize: '10px',
                        padding: '2px 6px',
                        borderRadius: '4px',
                        fontWeight: '700',
                        marginTop: '3px',
                        backgroundColor: order.paymentStatus === 'PAID' ? '#dcfce7' : '#fef3c7',
                        color: order.paymentStatus === 'PAID' ? '#15803d' : '#b45309',
                      }}
                    >
                      {order.paymentStatus === 'PAID' ? 'ĐÃ THANH TOÁN' : 'CHỜ THANH TOÁN'}
                    </span>
                  </td>
                  <td>
                    <select
                      value={selectedStatuses[order.id] || order.status}
                      onChange={(e) =>
                        setSelectedStatuses((prev) => ({
                          ...prev,
                          [order.id]: parseInt(e.target.value),
                        }))
                      }
                    >
                      <option value={ORDER_STATUS.PENDING}>Chờ xác nhận</option>
                      <option value={ORDER_STATUS.PICKED_UP}>Shipper nhận hàng</option>
                      <option value={ORDER_STATUS.IN_TRANSIT}>Hàng đang di chuyển</option>
                      <option value={ORDER_STATUS.DELIVERED}>Đã giao thành công</option>
                      <option value={ORDER_STATUS.CANCELED}>Đã hủy đơn</option>
                    </select>
                  </td>
                  <td className={styles.actionsButton}>
                    <button onClick={() => handleUpdateStatus(order.id)}>
                      Cập nhật trạng thái
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Đơn hàng đã hủy */}
        <div className={styles.canceledOrders}>
          <h3>Đơn Hàng Đã Hủy</h3>
          <table>
            <thead>
              <tr>
                <th>ID Đơn Hàng</th>
                <th>Người Dùng</th>
                <th>Sản Phẩm</th>
                <th>Tổng Giá</th>
                <th>Trạng Thái</th>
                <th>Hành Động</th>
              </tr>
            </thead>
            <tbody>
              {canceledOrders.map((order) => (
                <tr key={order.id}>
                  <td>{order.id}</td>
                  <td>
                    <strong>{order.fullname}</strong> ({order.user?.username})
                    {order.branch && (
                      <div style={{ marginTop: '5px', fontSize: '11.5px', color: '#166534', background: '#f0fdf4', padding: '3px 6px', borderRadius: '4px', border: '1px solid #bbf7d0' }}>
                        🏬 <strong>{order.branch.name}</strong>
                        {order.distanceKm !== undefined && order.distanceKm !== null && (
                          <span> (Cách {order.distanceKm} km)</span>
                        )}
                      </div>
                    )}
                  </td>
                  <td>
                    {order.orderDetails && order.orderDetails.map((detail) => (
                      <div key={detail.id}>
                        {detail.product?.name} - {detail.color} - {detail.size} - {detail.totalMoney} VND
                      </div>
                    ))}
                  </td>
                  <td>
                    {order.totalMoney} VND
                    <div style={{ fontSize: '11px', color: '#6b7280', marginTop: '4px' }}>
                      {order.paymentMethod === 'QR_SANDBOX' ? '📱 VietQR' : '🚚 COD'}
                    </div>
                    <span
                      style={{
                        display: 'inline-block',
                        fontSize: '10px',
                        padding: '2px 6px',
                        borderRadius: '4px',
                        fontWeight: '700',
                        marginTop: '3px',
                        backgroundColor: order.paymentStatus === 'PAID' ? '#dcfce7' : '#fef3c7',
                        color: order.paymentStatus === 'PAID' ? '#15803d' : '#b45309',
                      }}
                    >
                      {order.paymentStatus === 'PAID' ? 'ĐÃ THANH TOÁN' : 'CHỜ THANH TOÁN'}
                    </span>
                  </td>
                  <td>
                    <select
                      value={selectedStatuses[order.id] || order.status}
                      onChange={(e) =>
                        setSelectedStatuses((prev) => ({
                          ...prev,
                          [order.id]: parseInt(e.target.value),
                        }))
                      }
                    >
                      <option value={ORDER_STATUS.PENDING}>Chờ xác nhận</option>
                      <option value={ORDER_STATUS.PICKED_UP}>Shipper nhận hàng</option>
                      <option value={ORDER_STATUS.IN_TRANSIT}>Hàng đang di chuyển</option>
                      <option value={ORDER_STATUS.DELIVERED}>Đã giao thành công</option>
                      <option value={ORDER_STATUS.CANCELED}>Đã hủy đơn</option>
                    </select>
                  </td>
                  <td className={styles.actionsButton}>
                    <button onClick={() => handleUpdateStatus(order.id)}>
                      Cập nhật trạng thái
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default OrderPage;