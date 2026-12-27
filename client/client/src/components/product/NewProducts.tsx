// Import React hooks, Link điều hướng, axios gọi API backend và CSS Module
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import styles from './NewProducts.module.css';

// Interface mô tả thông tin danh mục sản phẩm
interface Category {
  id: number;
  name: string;
}

// Interface mô tả dữ liệu sản phẩm hiển thị trong danh sách sản phẩm mới
interface Product {
  id: number;
  name: string;
  price: number;
  thumbnail: string;
}

const NewProducts: React.FC = () => {
  // State lưu danh sách danh mục, tab danh mục đang chọn, danh sách sản phẩm và trạng thái tải
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState<boolean>(false);

  // Gọi API GET /categories/all lấy danh sách danh mục từ backend và mặc định chọn danh mục đầu tiên
  useEffect(() => {
    axios
      .get('http://localhost:8080/categories/all')
      .then((response) => {
        const categoryList: Category[] = response.data.data;
        setCategories(categoryList);
        if (categoryList.length > 0) {
          setSelectedCategory(categoryList[0].name);
        }
      })
      .catch((error) => {
        console.error('Error fetching categories:', error);
      });
  }, []);

  // Gọi API GET /products/category với params (name, page=0, size=3) mỗi khi tab danh mục thay đổi
  useEffect(() => {
    if (!selectedCategory) return;
    setLoading(true);
    axios
      .get('http://localhost:8080/products/category', {
        params: { name: selectedCategory, page: 0, size: 3 }
      })
      .then((response) => {
        const pageData = response.data.data;
        setProducts(pageData.content);
        setLoading(false);
      })
      .catch((error) => {
        console.error('Error fetching products for category:', error);
        setLoading(false);
      });
  }, [selectedCategory]);

  // Handler chuyển tab danh mục: xóa tạm danh sách cũ và cập nhật selectedCategory
  const handleCategoryChange = (catName: string) => {
    setProducts([]);
    setSelectedCategory(catName);
  };

  // Render khối Sản phẩm mới gồm các tab danh mục, lưới sản phẩm và nút Xem thêm
  return (
    <div className={styles.newProducts}>
      <h2>Sản phẩm mới</h2>
      {/* Thanh tab chọn danh mục */}
      <div className={styles.categoryTabs}>
        {categories.map((cat) => (
          <button
            key={cat.id}
            className={`${styles.tabBtn} ${cat.name === selectedCategory ? styles.active : ''}`}
            onClick={() => handleCategoryChange(cat.name)}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {/* Danh sách 3 sản phẩm thuộc danh mục đang chọn */}
      <div className={styles.productList}>
        {loading ? (
          <p>Loading...</p>
        ) : (
          products.map((product) => (
            <Link to={`/product/${product.id}`} key={product.id} className={styles.noUnderline}>
              <div className={styles.productItem}>
                <div className={styles.productImage}>
                  <img src={`http://localhost:8080${product.thumbnail}`} alt={product.name} />
                </div>
                <p className={styles.productName}>{product.name}</p>
                <p className={styles.productPrice}>
                  {product.price.toLocaleString('vi-VN')}₫
                </p>
              </div>
            </Link>
          ))
        )}
      </div>

      {/* Nút chuyển đến trang xem tất cả sản phẩm của danh mục đang chọn */}
      <div className={styles.seeMore}>
        <Link to={`/danh-muc/${selectedCategory}`} className={styles.btn}>
          Xem thêm
        </Link>
      </div>
    </div>
  );
};

export default NewProducts;
