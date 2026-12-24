// src/components/products/ProductList.tsx
import React, { useState, useEffect, useMemo } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import './ProductList.css';

interface ProductImage {
  id: number;
  imageUrl: string;
  createdAt: string;
}

interface Category {
  id: number;
  name: string;
  createdAt: string;
  updatedAt: string;
}

export interface Product {
  id: number;
  name: string;
  price: number;
  thumbnail: string;
  description: string;
  createdAt: string;
  updatedAt: string;
  category: Category;
  images: ProductImage[];
}

interface ProductPage {
  content: Product[];
  totalPages: number;
  totalElements: number;
  number: number;
}

const ProductList: React.FC = () => {
  const { category } = useParams<{ category: string }>();
  const [searchParams] = useSearchParams();
  const searchQuery = searchParams.get('q')?.trim() || '';

  const [products, setProducts] = useState<Product[]>([]);
  const [totalPages, setTotalPages] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');

  const [sortOption, setSortOption] = useState<string>('default');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const productsPerPage = 8; // Đặt số sản phẩm mỗi trang cho hợp lý (có thể đổi thành 4 hoặc 8 tùy ý)

  // Gọi API lấy danh sách sản phẩm theo từ khóa tìm kiếm (?q=), tất cả, hoặc theo danh mục
  useEffect(() => {
    setCurrentPage(1);
  }, [category, searchQuery]);

  // Gọi API lấy danh sách sản phẩm theo từ khóa tìm kiếm (?q=), tất cả, hoặc theo danh mục
  useEffect(() => {
    setLoading(true);
    setError('');
    let apiUrl = '';
    let params: any = { page: currentPage - 1, size: productsPerPage };

    if (searchQuery) {
      apiUrl = 'http://localhost:8080/products/search';
      params.name = searchQuery;
    } else if (category && category.toLowerCase() === 'all') {
      apiUrl = 'http://localhost:8080/products/all';
    } else {
      apiUrl = 'http://localhost:8080/products/category';
      params.name = category;
    }

    axios
      .get(apiUrl, { params })
      .then((response) => {
        const productPage: ProductPage = response.data.data;
        setProducts(productPage ? productPage.content : []);
        setTotalPages(productPage ? productPage.totalPages : 0);
        setLoading(false);
      })
      .catch((err) => {
        if (err.response && err.response.status === 404) {
          setProducts([]);
          setTotalPages(0);
          setLoading(false);
        } else {
          console.error('Error fetching products:', err);
          setError('Lỗi khi tải sản phẩm');
          setLoading(false);
        }
      });
  }, [category, searchQuery, currentPage, productsPerPage]);

  const handleSortChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setSortOption(e.target.value);
    setCurrentPage(1);
  };

  const imageBaseUrl = 'http://localhost:8080';

  const sortedProducts = useMemo(() => {
    let sorted = [...products];
    switch (sortOption) {
      case 'priceAsc':
        sorted.sort((a, b) => a.price - b.price);
        break;
      case 'priceDesc':
        sorted.sort((a, b) => b.price - a.price);
        break;
      case 'nameAsc':
        sorted.sort((a, b) => a.name.localeCompare(b.name));
        break;
      default:
        break;
    }
    return sorted;
  }, [sortOption, products]);

  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  // Thuật toán rút gọn số trang hiển thị
  const renderPaginationNumbers = () => {
    const delta = 2;
    const range = [];
    const rangeWithDots: (number | string)[] = [];
    let l: number | undefined;

    for (let i = 1; i <= totalPages; i++) {
      if (i === 1 || i === totalPages || (i >= currentPage - delta && i <= currentPage + delta)) {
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
        return <span key={`dot-${index}`} className="pagination-dots">...</span>;
      }
      const pageNum = page as number;
      return (
        <button
          key={pageNum}
          className={currentPage === pageNum ? 'active' : ''}
          onClick={() => handlePageChange(pageNum)}
        >
          {pageNum}
        </button>
      );
    });
  };

  if (loading) return <p style={{ textAlign: 'center', padding: '40px' }}>Đang tải...</p>;
  if (error) return <p style={{ textAlign: 'center', color: 'red', padding: '40px' }}>{error}</p>;

  return (
    <div>
      <div className="filter-bar">
        <label htmlFor="sort-select">Sắp xếp: </label>
        <select id="sort-select" value={sortOption} onChange={handleSortChange}>
          <option value="default">Mặc định</option>
          <option value="priceAsc">Giá: Tăng dần</option>
          <option value="priceDesc">Giá: Giảm dần</option>
          <option value="nameAsc">Tên: A-Z</option>
        </select>
      </div>

      {sortedProducts.length === 0 ? (
        <p style={{ textAlign: 'center', padding: '40px' }}>Không có sản phẩm trong danh mục này.</p>
      ) : (
        <div className="product-list">
          {sortedProducts.map((item: Product) => (
            <div className="product-card" key={item.id}>
              <Link className="custom-link" to={`/product/${item.id}`}>
                <img src={`${imageBaseUrl}${item.thumbnail}`} alt={item.name} className="product-image" />
                <h3 className="product-name">{item.name}</h3>
              </Link>
              <p className="product-price">{item.price.toLocaleString('vi-VN')}₫</p>
            </div>
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="pagination">
          <button
            onClick={() => handlePageChange(currentPage - 1)}
            disabled={currentPage === 1}
          >
            Prev
          </button>

          {renderPaginationNumbers()}

          <button
            onClick={() => handlePageChange(currentPage + 1)}
            disabled={currentPage === totalPages || totalPages === 0}
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
};

export default ProductList;