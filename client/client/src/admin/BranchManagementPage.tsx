// Import React hooks, axios, CSS Module và hàm fetchActiveBranches từ apiService
import React, { useEffect, useState } from 'react';
import axios from 'axios';
import styles from './BranchManagementPage.module.css';
import { Branch, fetchActiveBranches } from '../service/apiService';

// Interface mô tả thông tin sản phẩm và bản ghi tồn kho tại chi nhánh
interface ProductInfo {
  id: number;
  name: string;
  price: number;
  thumbnail?: string;
  stockQuantity: number;
}

interface InventoryItem {
  id: number;
  stockQuantity: number;
  product: ProductInfo;
  branch: {
    id: number;
    name: string;
  };
}

const BranchManagementPage: React.FC = () => {
  // State quản lý tab hiện tại, danh sách chi nhánh, tồn kho đang xem và chỉnh sửa số lượng
  const [activeTab, setActiveTab] = useState<'branches' | 'inventory' | 'transfer'>('branches');
  const [branches, setBranches] = useState<Branch[]>([]);
  const [selectedBranchId, setSelectedBranchId] = useState<number>(1);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [loadingInventory, setLoadingInventory] = useState<boolean>(false);
  const [searchKeyword, setSearchKeyword] = useState<string>('');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const itemsPerPage = 10;
  const [editingStocks, setEditingStocks] = useState<{ [productId: number]: number }>({});
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // States cho form điều chuyển kho
  const [fromBranchId, setFromBranchId] = useState<number>(1);
  const [toBranchId, setToBranchId] = useState<number>(2);
  const [transferProductId, setTransferProductId] = useState<number | ''>('');
  const [transferQuantity, setTransferQuantity] = useState<number>(1);
  const [isSubmittingTransfer, setIsSubmittingTransfer] = useState<boolean>(false);

  // Lấy accessToken từ localStorage để xác thực Bearer token khi gọi API chi nhánh/kho
  const token = localStorage.getItem('accessToken') || '';

  // Tải danh sách chi nhánh đang hoạt động khi component mount để thiết lập chi nhánh mặc định
  useEffect(() => {
    fetchActiveBranches().then((data) => {
      setBranches(data);
      if (data.length > 0) {
        setSelectedBranchId(data[0].id);
        setFromBranchId(data[0].id);
        if (data.length > 1) {
          setToBranchId(data[1].id);
        }
      }
    });
  }, []);

  // Gọi API GET /branches/{branchId}/inventory (kèm Bearer token) để tải tồn kho của chi nhánh được chọn
  const fetchBranchInventory = (branchId: number) => {
    setLoadingInventory(true);
    axios
      .get(`http://localhost:8080/branches/${branchId}/inventory`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((res) => {
        const items: InventoryItem[] = res.data.data || [];
        setInventory(items);
        const stocksMap: { [id: number]: number } = {};
        items.forEach((item) => {
          stocksMap[item.product.id] = item.stockQuantity;
        });
        setEditingStocks(stocksMap);
        setLoadingInventory(false);
      })
      .catch((err) => {
        console.error('Lỗi tải tồn kho chi nhánh:', err);
        setLoadingInventory(false);
      });
  };

  // Tự động tải lại tồn kho khi đổi chi nhánh hoặc chuyển sang tab tồn kho/điều chuyển
  useEffect(() => {
    if (activeTab === 'inventory' || activeTab === 'transfer') {
      fetchBranchInventory(selectedBranchId);
    }
  }, [selectedBranchId, activeTab]);

  // Cập nhật tồn kho sản phẩm tại chi nhánh qua API PUT /branches/{branchId}/inventory/{productId}
  const handleUpdateStock = (productId: number) => {
    const qty = editingStocks[productId];
    if (qty === undefined || qty < 0) {
      alert('Số lượng không hợp lệ');
      return;
    }

    axios
      .put(
        `http://localhost:8080/branches/${selectedBranchId}/inventory/${productId}`,
        { quantity: qty },
        { headers: { Authorization: `Bearer ${token}` } }
      )
      .then(() => {
        setMessage({ type: 'success', text: `Cập nhật tồn kho sản phẩm #${productId} thành công!` });
        setTimeout(() => setMessage(null), 3500);
      })
      .catch((err) => {
        console.error('Lỗi cập nhật kho:', err);
        setMessage({ type: 'error', text: 'Không thể cập nhật tồn kho. Vui lòng kiểm tra quyền!' });
      });
  };

  // Xử lý điều chuyển hàng nội bộ qua API POST /branches/transfer-inventory với payload { fromBranchId, toBranchId, productId, quantity }
  const handleTransferSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!transferProductId) {
      alert('Vui lòng chọn sản phẩm cần điều chuyển!');
      return;
    }
    if (fromBranchId === toBranchId) {
      alert('Chi nhánh gửi và chi nhánh nhận không được trùng nhau!');
      return;
    }
    if (transferQuantity <= 0) {
      alert('Số lượng chuyển phải lớn hơn 0!');
      return;
    }

    setIsSubmittingTransfer(true);
    axios
      .post(
        'http://localhost:8080/branches/transfer-inventory',
        {
          fromBranchId,
          toBranchId,
          productId: Number(transferProductId),
          quantity: Number(transferQuantity),
        },
        { headers: { Authorization: `Bearer ${token}` } }
      )
      .then(() => {
        setMessage({
          type: 'success',
          text: `Đã điều chuyển thành công ${transferQuantity} sản phẩm sang chi nhánh mới!`,
        });
        setIsSubmittingTransfer(false);
        setTransferQuantity(1);
        fetchBranchInventory(selectedBranchId);
        setTimeout(() => setMessage(null), 4000);
      })
      .catch((err) => {
        console.error('Lỗi điều chuyển kho:', err);
        const errMsg = err.response?.data?.message || 'Lỗi khi điều chuyển kho';
        setMessage({ type: 'error', text: errMsg });
        setIsSubmittingTransfer(false);
      });
  };

  // Lọc danh sách tồn kho theo từ khóa tìm kiếm và phân trang (10 sản phẩm/trang)
  const filteredInventory = inventory.filter((item) =>
    item.product?.name?.toLowerCase().includes(searchKeyword.toLowerCase())
  );
  const totalPages = Math.max(1, Math.ceil(filteredInventory.length / itemsPerPage));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const paginatedInventory = filteredInventory.slice(
    (safeCurrentPage - 1) * itemsPerPage,
    safeCurrentPage * itemsPerPage
  );

  const selectedProductInFromBranch = inventory.find(
    (i) => i.product.id === Number(transferProductId)
  );

  // Render giao diện quản lý đa chi nhánh gồm thanh thông báo, điều hướng 3 tab và nội dung từng tab
  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h2>Quản Lý Chi Nhánh & Tồn Kho (Multi-Branch)</h2>
        <p>Theo dõi mạng lưới cửa hàng, điều phối hàng tồn và kiểm soát kho theo từng chi nhánh</p>
      </div>

      {message && (
        <div className={message.type === 'success' ? styles.alertSuccess : styles.alertError}>
          {message.text}
        </div>
      )}

      {/* Tabs */}
      <div className={styles.tabNav}>
        <button
          className={`${styles.tabBtn} ${activeTab === 'branches' ? styles.active : ''}`}
          onClick={() => setActiveTab('branches')}
        >
          Danh Sách Chi Nhánh
        </button>
        <button
          className={`${styles.tabBtn} ${activeTab === 'inventory' ? styles.active : ''}`}
          onClick={() => setActiveTab('inventory')}
        >
          Tồn Kho Theo Chi Nhánh
        </button>
        <button
          className={`${styles.tabBtn} ${activeTab === 'transfer' ? styles.active : ''}`}
          onClick={() => setActiveTab('transfer')}
        >
          Điều Chuyển Kho Nội Bộ
        </button>
      </div>

      {/* TAB 1: DANH SÁCH CHI NHÁNH */}
      {activeTab === 'branches' && (
        <div>
          <div className={styles.branchGrid}>
            {branches.map((b) => (
              <div key={b.id} className={styles.branchCard}>
                <div className={styles.branchCardTop}>
                  <h3>{b.name}</h3>
                  <span className={styles.statusActive}>Đang hoạt động</span>
                </div>
                <div className={styles.branchDetail}>
                  <p><strong>Địa chỉ:</strong> {b.address}</p>
                  <p><strong>Hotline:</strong> {b.phoneNumber}</p>
                  <p><strong>Tọa độ GPS:</strong> {b.latitude}, {b.longitude}</p>
                  <p><strong>Giờ mở cửa:</strong> 08:30 - 21:30 hàng ngày</p>
                </div>
                <div className={styles.branchCardActions}>
                  <button
                    className={styles.btnAction}
                    onClick={() => {
                      setSelectedBranchId(b.id);
                      setActiveTab('inventory');
                    }}
                  >
                    Xem kho chi nhánh này
                  </button>
                  <a
                    href={`https://www.google.com/maps/dir/?api=1&destination=${b.latitude},${b.longitude}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.btnAction}
                  >
                    Google Maps
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: TỒN KHO THEO CHI NHÁNH */}
      {activeTab === 'inventory' && (
        <div>
          <div className={styles.inventoryControls}>
            <div className={styles.branchSelector}>
              <label>Chọn chi nhánh xem kho:</label>
              <select
                value={selectedBranchId}
                onChange={(e) => setSelectedBranchId(Number(e.target.value))}
              >
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>

            <input
              type="text"
              placeholder="Tìm kiếm sản phẩm theo tên..."
              value={searchKeyword}
              onChange={(e) => setSearchKeyword(e.target.value)}
              className={styles.searchInput}
            />
          </div>

          <div className={styles.tableWrapper}>
            {loadingInventory ? (
              <p style={{ padding: '24px', textAlign: 'center', color: '#64748b' }}>
                Đang tải dữ liệu tồn kho...
              </p>
            ) : filteredInventory.length === 0 ? (
              <p style={{ padding: '24px', textAlign: 'center', color: '#64748b' }}>
                Không tìm thấy sản phẩm nào trong kho của chi nhánh này.
              </p>
            ) : (
              <>
              <table className={styles.inventoryTable}>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Tên Sản Phẩm</th>
                    <th>Đơn Giá</th>
                    <th>Tồn Kho Chi Nhánh Này</th>
                    <th>Cập Nhật Số Lượng</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedInventory.map((item) => (
                    <tr key={item.id}>
                      <td>#{item.product.id}</td>
                      <td>
                        <strong>{item.product.name}</strong>
                      </td>
                      <td>{item.product.price?.toLocaleString('vi-VN')} VND</td>
                      <td>
                        <input
                          type="number"
                          min="0"
                          className={styles.stockInput}
                          value={
                            editingStocks[item.product.id] !== undefined
                              ? editingStocks[item.product.id]
                              : item.stockQuantity
                          }
                          onChange={(e) =>
                            setEditingStocks({
                              ...editingStocks,
                              [item.product.id]: parseInt(e.target.value) || 0,
                            })
                          }
                        />
                      </td>
                      <td>
                        <button
                          className={styles.btnSaveStock}
                          onClick={() => handleUpdateStock(item.product.id)}
                        >
                          Lưu Kho
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {totalPages > 1 && (
                <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px', marginTop: '16px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    disabled={safeCurrentPage === 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    style={{ padding: '6px 12px', cursor: safeCurrentPage === 1 ? 'not-allowed' : 'pointer', borderRadius: '4px', border: '1px solid #cbd5e1', background: '#fff' }}
                  >
                    Trang trước
                  </button>
                  <span style={{ fontSize: '14px', color: '#475569' }}>
                    Trang <strong>{safeCurrentPage}</strong> / {totalPages} ({filteredInventory.length} sản phẩm)
                  </span>
                  <button
                    type="button"
                    disabled={safeCurrentPage === totalPages}
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    style={{ padding: '6px 12px', cursor: safeCurrentPage === totalPages ? 'not-allowed' : 'pointer', borderRadius: '4px', border: '1px solid #cbd5e1', background: '#fff' }}
                  >
                    Trang sau
                  </button>
                </div>
              )}
              </>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: ĐIỀU CHUYỂN KHO NỘI BỘ */}
      {activeTab === 'transfer' && (
        <div className={styles.transferCard}>
          <h3>Điều Chuyển Hàng Giữa 2 Chi Nhánh</h3>
          <form onSubmit={handleTransferSubmit}>
            <div className={styles.formGroup}>
              <label>Từ chi nhánh xuất hàng (Kho nguồn):</label>
              <select
                value={fromBranchId}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setFromBranchId(val);
                  setSelectedBranchId(val);
                }}
              >
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>

            <div className={styles.formGroup}>
              <label>Đến chi nhánh nhận hàng (Kho đích):</label>
              <select
                value={toBranchId}
                onChange={(e) => setToBranchId(Number(e.target.value))}
              >
                {branches.map((b) => (
                  <option key={b.id} value={b.id} disabled={b.id === fromBranchId}>
                    {b.name} {b.id === fromBranchId ? '(Trùng kho xuất)' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className={styles.formGroup}>
              <label>Chọn sản phẩm cần chuyển:</label>
              <select
                value={transferProductId}
                onChange={(e) => setTransferProductId(Number(e.target.value) || '')}
                required
              >
                <option value="">-- Chọn sản phẩm --</option>
                {inventory.map((item) => (
                  <option key={item.product.id} value={item.product.id}>
                    #{item.product.id} - {item.product.name} (Hiện có: {item.stockQuantity} chiếc)
                  </option>
                ))}
              </select>
              {selectedProductInFromBranch && (
                <div className={styles.availableStockNotice}>
                  Số lượng sẵn sàng chuyển tại kho nguồn:{' '}
                  {selectedProductInFromBranch.stockQuantity} chiếc
                </div>
              )}
            </div>

            <div className={styles.formGroup}>
              <label>Số lượng điều chuyển:</label>
              <input
                type="number"
                min="1"
                max={selectedProductInFromBranch?.stockQuantity || 9999}
                value={transferQuantity}
                onChange={(e) => setTransferQuantity(Number(e.target.value) || 1)}
                required
              />
            </div>

            <button
              type="submit"
              className={styles.btnSubmitTransfer}
              disabled={isSubmittingTransfer}
            >
              {isSubmittingTransfer ? 'Đang thực hiện chuyển kho...' : 'Xác Nhận Điều Chuyển Hàng'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};

export default BranchManagementPage;
