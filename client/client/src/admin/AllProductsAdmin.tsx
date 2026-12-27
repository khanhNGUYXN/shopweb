// Import React hooks, axios, CSS Module và useNavigate để chuyển sang trang chỉnh sửa
import React, { useState, useEffect } from 'react';
import axios from 'axios';
import styles from './ProductAdmin.module.css';
import { useNavigate } from 'react-router-dom';

// Các interface mô tả cấu trúc Danh mục, Hình ảnh, Kích thước, Màu sắc, Sản phẩm và dữ liệu phân trang
interface Category {
  id: number;
  name: string;
}

interface Image {
  id: number;
  imageUrl: string;
}

interface Size {
  id: number;
  name: string;
}

interface Color {
  id: number;
  name: string;
}

interface Product {
  id: number;
  name: string;
  description: string;
  price: number;
  thumbnail: string;
  category: Category;
  images: Image[];
  sizes: Size[];
  colors: Color[];
}

interface PaginatedProducts {
  content: Product[];
  totalPages: number;
  number: number; // số trang hiện tại (0-indexed)
  totalElements: number;
}

// URL gốc của server backend
const BASE_URL = "http://localhost:8080";

const AllProductsAdmin: React.FC = () => {
  // State lưu danh sách sản phẩm, danh mục, bộ lọc tìm kiếm và thông tin phân trang
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [currentPage, setCurrentPage] = useState<number>(0); // 0-indexed
  const [totalPages, setTotalPages] = useState<number>(1);
  const navigate = useNavigate();

  // Lấy danh sách danh mục từ API GET /categories/all khi mount component
  useEffect(() => {
    axios.get(`${BASE_URL}/categories/all`)
      .then(response => {
        if (response.data && Array.isArray(response.data.data)) {
          setCategories(response.data.data);
        }
      })
      .catch(error => {
        console.error('Lỗi khi lấy danh sách danh mục:', error);
      });
  }, []);

  // Gọi API tìm kiếm (/products/search), tất cả (/products/all) hoặc theo danh mục (/products/category) có debounce 500ms
  useEffect(() => {
    const delaySearch = setTimeout(() => {
      let url = "";

      if (searchTerm.trim() !== "") {
        url = `${BASE_URL}/products/search?name=${encodeURIComponent(searchTerm)}&page=${currentPage}&size=5`;
      } else if (selectedCategory === "all") {
        url = `${BASE_URL}/products/all?page=${currentPage}&size=5`;
      } else {
        url = `${BASE_URL}/products/category?name=${encodeURIComponent(selectedCategory)}&page=${currentPage}&size=5`;
      }

      axios.get(url)
        .then(response => {
          if (response.data && response.data.data && Array.isArray(response.data.data.content)) {
            const paginated: PaginatedProducts = response.data.data;
            setProducts(paginated.content);
            setTotalPages(paginated.totalPages);
          } else {
            setProducts([]);
          }
        })
        .catch(error => {
          console.error('Lỗi khi lấy danh sách sản phẩm:', error);
          setProducts([]);
        });

    }, 500);

    return () => clearTimeout(delaySearch);
  }, [searchTerm, selectedCategory, currentPage]);

  // Điều hướng sang trang chỉnh sửa và truyền dữ liệu sản phẩm qua router state
  const handleEdit = (product: Product) => {
    navigate('/admin/edit-product', { state: product });
  };

  // Hàm gọi lại API lấy danh sách sản phẩm theo bộ lọc và trang hiện tại
  const fetchProducts = () => {
    let url = "";

    if (searchTerm.trim() !== "") {
      url = `${BASE_URL}/products/search?name=${encodeURIComponent(searchTerm)}&page=${currentPage}&size=5`;
    } else if (selectedCategory === "all") {
      url = `${BASE_URL}/products/all?page=${currentPage}&size=5`;
    } else {
      url = `${BASE_URL}/products/category?name=${encodeURIComponent(selectedCategory)}&page=${currentPage}&size=5`;
    }

    axios.get(url)
      .then(response => {
        if (response.data && response.data.data && Array.isArray(response.data.data.content)) {
          setProducts(response.data.data.content);
          setTotalPages(response.data.data.totalPages);
        } else {
          setProducts([]);
        }
      })
      .catch(error => {
        console.error('Lỗi khi lấy danh sách sản phẩm:', error);
        setProducts([]);
      });
  };

  // Xử lý xóa sản phẩm: xác nhận và gọi DELETE /products/delete/{productId}, sau đó làm mới danh sách
  const handleDelete = (productId: number) => {
    if (window.confirm(`Bạn có chắc chắn muốn xóa sản phẩm ${productId}?`)) {
      axios.delete(`${BASE_URL}/products/delete/${productId}`)
        .then(response => {
          alert(`Sản phẩm ${productId} đã được xóa thành công!`);
          setProducts(prevProducts => prevProducts.filter(p => p.id !== productId));
          fetchProducts();
        })
        .catch(error => {
          console.error('Lỗi khi xóa sản phẩm:', error);
          alert('Có lỗi xảy ra khi xóa sản phẩm.');
        });
    }
  };

  // Chuyển sang trang chỉ định nếu nằm trong giới hạn hợp lệ
  const goToPage = (page: number) => {
    if (page >= 0 && page < totalPages) {
      setCurrentPage(page);
    }
  };

  // Thuật toán rút gọn phân trang thông minh (cho trang 0-indexed)
  const renderPaginationNumbers = () => {
    const delta = 2;
    const range = [];
    const rangeWithDots: (number | string)[] = [];
    let l: number | undefined;

    // Chuyển đổi sang hiển thị 1-indexed cho dễ tính toán thuật toán, rồi trừ lại sau
    const currentUiPage = currentPage + 1;
    const totalUiPages = totalPages;

    for (let i = 1; i <= totalUiPages; i++) {
      if (i === 1 || i === totalUiPages || (i >= currentUiPage - delta && i <= currentUiPage + delta)) {
        range.push(i);
      }
    }

    for (let i of range) {
      if (l) {
        if (i - l === 2) {
          rangeWithDots.push(l + 1);
        } else if (i - l !== 1) {
          rangeWithDots.push('...');
        }
      }
      rangeWithDots.push(i);
      l = i;
    }

    return rangeWithDots.map((page, index) => {
      if (page === '...') {
        return <span key={`dot-${index}`} className={styles.paginationDots} style={{ padding: '0 8px', display: 'flex', alignItems: 'center' }}>...</span>;
      }
      const pageNum = page as number;
      const targetIndex = pageNum - 1; // đổi về 0-indexed để gọi API
      return (
        <button
          key={pageNum}
          onClick={() => goToPage(targetIndex)}
          className={currentPage === targetIndex ? styles.activePage : ''}
        >
          {pageNum}
        </button>
      );
    });
  };

  // Render giao diện danh sách sản phẩm admin: bộ lọc danh mục/tìm kiếm, lưới thẻ sản phẩm và thanh phân trang
  return (
    <div className={styles.container}>
      <h2 className={styles.title}>Danh Sách Sản Phẩm</h2>
      {/* Bộ lọc theo danh mục và ô nhập từ khóa tìm kiếm */}
      <div className={styles.filters}>
        <select
          value={selectedCategory}
          onChange={(e) => {
            setSelectedCategory(e.target.value);
            setCurrentPage(0);
          }}
          className={styles.select}
        >
          <option value="all">Tất cả danh mục</option>
          {categories.map(category => (
            <option key={category.id} value={category.name}>
              {category.name}
            </option>
          ))}
        </select>
        <input
          type="text"
          placeholder="Tìm kiếm sản phẩm..."
          value={searchTerm}
          onChange={(e) => {
            setSearchTerm(e.target.value);
            setCurrentPage(0);
          }}
          className={styles.searchInput}
        />
      </div>

      {/* Lưới hiển thị các thẻ sản phẩm cùng nút Chỉnh sửa / Xóa */}
      <div className={styles.productGrid}>
        {products.length > 0 ? (
          products.map(product => (
            <div key={product.id} className={styles.productCard}>
              <img
                src={product.thumbnail ? `${BASE_URL}${product.thumbnail}` : 'https://via.placeholder.com/150'}
                alt={product.name}
                className={styles.productImage}
              />
              <h3 className={styles.productName}>{product.name}</h3>
              <p className={styles.productDescription}>{product.description}</p>
              <p className={styles.productPrice}>{product.price.toLocaleString('vi-VN')} đ</p>
              <div className={styles.actions}>
                <button
                  className={styles.editButton}
                  onClick={() => handleEdit(product)}
                >
                  Chỉnh Sửa
                </button>
                <button
                  className={styles.deleteButton}
                  onClick={() => handleDelete(product.id)}
                >
                  Xóa
                </button>
              </div>
            </div>
          ))
        ) : (
          <p className={styles.noData}>Không có dữ liệu</p>
        )}
      </div>

      {/* Thanh phân trang chỉ hiển thị khi tổng số trang lớn hơn 1 */}
      {totalPages > 1 && (
        <div className={styles.pagination}>
          <button onClick={() => goToPage(currentPage - 1)} disabled={currentPage === 0}>
            Previous
          </button>

          {renderPaginationNumbers()}

          <button onClick={() => goToPage(currentPage + 1)} disabled={currentPage === totalPages - 1}>
            Next
          </button>
        </div>
      )}
    </div>
  );
};

export default AllProductsAdmin;
