// Import React hooks, Link điều hướng, service fetchRecommendations và CSS Module
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  fetchRecommendations,
  RecommendationResponse,
  RecommendationStrategy,
} from '../../service/apiService';
import styles from './RecommendedProducts.module.css';

// Props truyền vào gồm ID sản phẩm đang xem (nếu ở trang chi tiết) và số lượng gợi ý tối đa
interface RecommendedProductsProps {
  currentProductId?: number;
  limit?: number;
}

// Bảng ánh xạ chiến lược gợi ý từ backend sang nhãn tiếng Việt hiển thị trên badge
const strategyLabelMap: Record<RecommendationStrategy, string> = {
  PURCHASE_HISTORY: 'Lịch sử mua hàng',
  VIEW_HISTORY: 'Lịch sử xem',
  CURRENT_PRODUCT: 'Sản phẩm đang xem',
  POPULAR: 'Nổi bật',
};

const RecommendedProducts: React.FC<RecommendedProductsProps> = ({
  currentProductId,
  limit = 4,
}) => {
  // State lưu dữ liệu gợi ý từ backend, trạng thái loading và URL gốc ảnh sản phẩm
  const [data, setData] = useState<RecommendationResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const imageBaseUrl = 'http://localhost:8080';

  // Gọi API gợi ý sản phẩm qua fetchRecommendations() khi currentProductId hoặc limit thay đổi
  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchRecommendations({ currentProductId, limit })
      .then((res) => {
        if (active) {
          setData(res);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [currentProductId, limit]);

  // Ẩn section nếu đang tải hoặc không có sản phẩm gợi ý nào
  if (loading || !data || !data.products || data.products.length === 0) {
    return null;
  }

  // Render section sản phẩm gợi ý gồm tiêu đề chiến lược, mô tả phụ và lưới thẻ sản phẩm
  return (
    <section className={styles.section}>
      {/* Phần tiêu đề và badge hiển thị chiến lược gợi ý (lịch sử mua, xem, nổi bật...) */}
      <div className={styles.header}>
        <div className={styles.titleRow}>
          <h2 className={styles.title}>{data.title}</h2>
          <span className={styles.strategyBadge}>
            {strategyLabelMap[data.strategy] || 'Gợi ý'}
          </span>
        </div>
        <p className={styles.subtitle}>{data.subtitle}</p>
      </div>

      {/* Lưới thẻ sản phẩm gợi ý, click sẽ cuộn lên đầu trang và điều hướng tới chi tiết */}
      <div className={styles.grid}>
        {data.products.map((item) => (
          <Link
            to={`/product/${item.id}`}
            key={item.id}
            className={styles.card}
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          >
            <div className={styles.imageWrapper}>
              <img
                src={`${imageBaseUrl}${item.thumbnail}`}
                alt={item.name}
                className={styles.image}
              />
            </div>
            <div className={styles.info}>
              {item.category?.name && (
                <span className={styles.categoryBadge}>{item.category.name}</span>
              )}
              <h4 className={styles.name}>{item.name}</h4>
              <div className={styles.price}>
                {item.price.toLocaleString('vi-VN')}₫
              </div>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
};

export default RecommendedProducts;
