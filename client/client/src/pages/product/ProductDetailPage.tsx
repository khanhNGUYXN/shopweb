// Import React hooks, Router, axios, icon, giải mã JWT, CSS Module, API service và component gợi ý sản phẩm
import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import { FaStar, FaRegStar, FaUser, FaUserSecret } from 'react-icons/fa';
import { jwtDecode } from 'jwt-decode';
import styles from './ProductDetail.module.css';
import {
  fetchProductReviews,
  submitProductReview,
  fetchRelatedProducts,
  recordProductView,
  ProductReviewSummary,
  RelatedProduct,
} from '../../service/apiService';
import RecommendedProducts from '../../components/product/RecommendedProducts';

// Các interface định nghĩa cấu trúc màu sắc, kích cỡ, ảnh, sản phẩm và thông tin người dùng
// Interface cho màu sắc và size
interface Color {
  id: number;
  name: string;
}

interface Size {
  id: number;
  name: string;
}

interface ProductImage {
  id: number;
  imageUrl: string;
}

interface Product {
  id: number;
  name: string;
  price: number;
  thumbnail: string;
  images: ProductImage[];
  description: string;
  colors: Color[];
  sizes: Size[];
}

interface LoggedInUserInfo {
  username: string;
  fullName: string;
}

// Bảng ánh xạ số sao sang nhãn đánh giá tiếng Việt
const ratingLabels: Record<number, string> = {
  1: 'Rất tệ',
  2: 'Tệ',
  3: 'Bình thường',
  4: 'Tốt',
  5: 'Tuyệt vời',
};

const ProductDetail: React.FC = () => {
  // Lấy id sản phẩm từ URL và khởi tạo các state chi tiết sản phẩm
  const { id } = useParams<{ id: string }>();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');

  // Lựa chọn màu sắc, size, số lượng
  const [selectedColor, setSelectedColor] = useState<string>('');
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [quantity, setQuantity] = useState<number>(1);

  // Gallery ảnh
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const imageBaseUrl = 'http://localhost:8080';

  // State cho Đánh giá & Bình luận
  const [reviewsSummary, setReviewsSummary] = useState<ProductReviewSummary | null>(null);
  const [aiReviewSummary, setAiReviewSummary] = useState<string>('');
  const [loadingAiSummary, setLoadingAiSummary] = useState<boolean>(false);
  const [aiSummaryError, setAiSummaryError] = useState<string>('');
  const [ratingInput, setRatingInput] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [commentInput, setCommentInput] = useState<string>('');
  const [userNameInput, setUserNameInput] = useState<string>('');
  const [isAnonymousInput, setIsAnonymousInput] = useState<boolean>(false);
  const [submittingReview, setSubmittingReview] = useState<boolean>(false);
  const [reviewError, setReviewError] = useState<string>('');
  const [reviewSuccess, setReviewSuccess] = useState<string>('');
  const [loggedInUser, setLoggedInUser] = useState<LoggedInUserInfo | null>(null);

  // State cho Sản phẩm tương tự (Recommend products)
  const [relatedProducts, setRelatedProducts] = useState<RelatedProduct[]>([]);
  const [loadingRelated, setLoadingRelated] = useState<boolean>(false);

  // Gọi API backend lấy danh sách đánh giá và điểm trung bình của sản phẩm
  const loadReviews = useCallback(async (productId: number) => {
    try {
      const summary = await fetchProductReviews(productId);
      setReviewsSummary(summary);
      setAiReviewSummary('');
      setAiSummaryError('');
    } catch (err) {
      console.error('Lỗi khi tải danh sách đánh giá:', err);
    }
  }, []);

  // Gọi API GET /api/v1/reviews/product/{id}/ai-summary để tóm tắt đánh giá bằng Gemini AI
  const handleAiSummarizeReviews = async () => {
    if (!id || loadingAiSummary) return;
    setLoadingAiSummary(true);
    setAiSummaryError('');
    try {
      const res = await axios.get(`http://localhost:8080/api/v1/reviews/product/${id}/ai-summary`);
      setAiReviewSummary(res.data?.data || 'Chưa có nội dung tóm tắt.');
    } catch (err: any) {
      setAiSummaryError(err?.response?.data?.message || 'Không thể tóm tắt đánh giá lúc này.');
    } finally {
      setLoadingAiSummary(false);
    }
  };

  // Gọi API backend lấy danh sách 4 sản phẩm tương tự
  const loadRelatedProducts = useCallback(async (productId: number) => {
    setLoadingRelated(true);
    try {
      const related = await fetchRelatedProducts(productId, 4);
      setRelatedProducts(related);
    } catch (err) {
      console.error('Lỗi khi tải sản phẩm tương tự:', err);
    } finally {
      setLoadingRelated(false);
    }
  }, []);

  // Kiểm tra trạng thái đăng nhập qua accessToken và lấy họ tên user từ backend
  useEffect(() => {
    const token = localStorage.getItem('accessToken');
    if (!token) {
      setLoggedInUser(null);
      return;
    }

    try {
      const decoded: any = jwtDecode(token);
      const username = decoded?.sub;
      if (username) {
        // Lấy thông tin họ tên user từ backend
        fetch(`http://localhost:8080/users/username/${username}`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        })
          .then((res) => (res.ok ? res.json() : null))
          .then((data) => {
            const fullName = data?.full_name || username;
            setLoggedInUser({ username, fullName });
            setUserNameInput(fullName);
          })
          .catch(() => {
            setLoggedInUser({ username, fullName: username });
            setUserNameInput(username);
          });
      }
    } catch (e) {
      console.error('Token không hợp lệ:', e);
      setLoggedInUser(null);
    }
  }, []);

  // Gọi API GET /products/{id} tải chi tiết sản phẩm, đồng thời tải đánh giá, sản phẩm tương tự và ghi nhận lượt xem
  useEffect(() => {
    if (!id) return;
    const productIdNum = Number(id);

    axios
      .get(`http://localhost:8080/products/${id}`)
      .then((response) => {
        const p: Product = response.data.data;
        setProduct(p);
        setLoading(false);
        if (p.images && p.images.length > 0) {
          setCurrentIndex(0);
        }
        if (p.colors && p.colors.length > 0) {
          setSelectedColor(p.colors[0].name);
        }
        if (p.sizes && p.sizes.length > 0) {
          setSelectedSize(p.sizes[0].name);
        }
      })
      .catch((err) => {
        console.error(err);
        setError('Lỗi khi tải thông tin sản phẩm');
        setLoading(false);
      });

    loadReviews(productIdNum);
    loadRelatedProducts(productIdNum);
    recordProductView(productIdNum);
  }, [id, loadReviews, loadRelatedProducts]);

  // Các hàm xử lý chọn màu sắc, size, số lượng và thêm sản phẩm vào giỏ hàng (localStorage)
  const handleColorChange = (color: string) => {
    setSelectedColor(color);
  };

  const handleSizeChange = (size: string) => {
    setSelectedSize(size);
  };

  const handleQuantityChange = (value: number) => {
    if (value < 1) return;
    setQuantity(value);
  };

  const handleAddToCart = () => {
    const mainImage =
      product?.images && product.images.length > 0
        ? product.images[currentIndex].imageUrl
        : product?.thumbnail;

    const cartItem = {
      productId: product?.id,
      name: product?.name,
      image: `${imageBaseUrl}${mainImage}`,
      color: selectedColor,
      size: selectedSize,
      quantity,
      price: product?.price,
    };

    const cart = JSON.parse(localStorage.getItem('cart') || '[]');
    const index = cart.findIndex(
      (item: any) =>
        item.productId === product?.id &&
        item.color === selectedColor &&
        item.size === selectedSize
    );

    if (index >= 0) {
      cart[index].quantity += quantity;
    } else {
      cart.push(cartItem);
    }

    localStorage.setItem('cart', JSON.stringify(cart));
    window.dispatchEvent(new Event('cartUpdated'));
  };

  // Chuyển ảnh trước/sau trong gallery
  const handlePrevImage = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
    }
  };

  const handleNextImage = () => {
    if (product && product.images && currentIndex < product.images.length - 1) {
      setCurrentIndex(currentIndex + 1);
    }
  };

  // Kiểm tra hợp lệ và gửi đánh giá/bình luận mới lên backend (kèm token nếu đã đăng nhập)
  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setReviewError('');
    setReviewSuccess('');

    if (!ratingInput || ratingInput < 1 || ratingInput > 5) {
      setReviewError('Vui lòng chọn số sao đánh giá (từ 1 đến 5 sao).');
      return;
    }

    const token = localStorage.getItem('accessToken');

    // Nếu chưa đăng nhập: bắt buộc phải nhập tên
    if (!token && !userNameInput.trim()) {
      setReviewError('Vui lòng nhập tên của bạn khi đánh giá ẩn danh / chưa đăng nhập.');
      return;
    }

    if (!commentInput.trim()) {
      setReviewError('Vui lòng nhập nội dung bình luận.');
      return;
    }

    setSubmittingReview(true);
    try {
      await submitProductReview(
        {
          productId: Number(id),
          rating: ratingInput,
          comment: commentInput.trim(),
          userName: userNameInput.trim(),
          isAnonymous: isAnonymousInput,
        },
        token
      );

      setReviewSuccess('Cảm ơn bạn! Đánh giá đã được đăng thành công.');
      setCommentInput('');
      if (!loggedInUser) {
        setUserNameInput('');
      }
      setRatingInput(5);
      setIsAnonymousInput(false);

      if (id) {
        await loadReviews(Number(id));
      }
    } catch (err: any) {
      const msg =
        err?.response?.data?.message || 'Có lỗi xảy ra khi gửi đánh giá. Vui lòng thử lại sau.';
      setReviewError(msg);
    } finally {
      setSubmittingReview(false);
    }
  };

  // Tính số lượng và phần trăm đánh giá theo từng mức sao, cùng hàm định dạng ngày giờ
  const getStarCount = (star: number) => {
    if (!reviewsSummary?.reviews) return 0;
    return reviewsSummary.reviews.filter((r) => r.rating === star).length;
  };

  const getStarPercentage = (star: number) => {
    if (!reviewsSummary || reviewsSummary.totalReviews === 0) return 0;
    return Math.round((getStarCount(star) / reviewsSummary.totalReviews) * 100);
  };

  const formatDate = (isoString: string) => {
    if (!isoString) return '';
    try {
      const d = new Date(isoString);
      return d.toLocaleDateString('vi-VN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return isoString;
    }
  };

  // Render trạng thái tải/lỗi hoặc giao diện chi tiết sản phẩm, đánh giá và gợi ý sản phẩm
  if (loading) return <p>Đang tải...</p>;
  if (error) return <p>{error}</p>;
  if (!product) return null;

  const mainImage =
    product.images && product.images.length > 0
      ? product.images[currentIndex].imageUrl
      : product.thumbnail;

  const averageRating = reviewsSummary?.averageRating ?? 0;
  const totalReviews = reviewsSummary?.totalReviews ?? 0;

  return (
    <div className={styles.detailContainer}>
      {/* Breadcrumb */}
      <div className={styles.breadcrumb}>
        <span>Trang chủ</span> <span>Danh mục</span> / <strong>{product.name}</strong>
      </div>

      {/* Container chia làm 2 cột: Gallery bên trái, Info bên phải */}
      <div className={styles.productDetailContainer}>
        {/* Gallery ảnh (bên trái) */}
        <div className={styles.galleryContainer}>
          <div className={styles.thumbnailList}>
            {product.images &&
              product.images.length > 0 &&
              product.images.map((img, index) => (
                <img
                  key={img.id}
                  src={`${imageBaseUrl}${img.imageUrl}`}
                  alt={product.name}
                  onClick={() => setCurrentIndex(index)}
                  className={`${styles.thumbnailItem} ${
                    currentIndex === index ? styles.active : ''
                  }`}
                />
              ))}
          </div>

          {/* Ảnh chính kèm nút chuyển ảnh */}
          <div className={styles.mainImageContainer}>
            <div className={styles.mainImageWrapper}>
              <img
                src={`${imageBaseUrl}${mainImage}`}
                alt={product.name}
                className={styles.mainImage}
              />
              {product.images && product.images.length > 1 && (
                <>
                  <button
                    className={styles.arrowBtnLeft}
                    onClick={handlePrevImage}
                    disabled={currentIndex === 0}
                  >
                    &#9664;
                  </button>
                  <button
                    className={styles.arrowBtnRight}
                    onClick={handleNextImage}
                    disabled={currentIndex === product.images.length - 1}
                  >
                    &#9654;
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Thông tin sản phẩm (bên phải) */}
        <div className={styles.productInfo}>
          <h1 className={styles.productName}>{product.name}</h1>

          {/* Hiển thị số sao trung bình & liên kết đánh giá */}
          <div className={styles.ratingHeader}>
            <div className={styles.starsRow}>
              {[1, 2, 3, 4, 5].map((star) => (
                <span
                  key={star}
                  className={star <= Math.round(averageRating) ? styles.starFilled : styles.starEmpty}
                >
                  ★
                </span>
              ))}
              <span className={styles.ratingScore}>
                {averageRating > 0 ? averageRating.toFixed(1) : 'Chưa có'} / 5
              </span>
            </div>
            <a href="#reviews-section" className={styles.reviewCountLink}>
              ({totalReviews} đánh giá)
            </a>
          </div>

          <p className={styles.productPrice}>{product.price.toLocaleString('vi-VN')}₫</p>

          {/* Màu sắc */}
          <div className={styles.colorSelection}>
            <span className={styles.label}>Màu</span>
            <div className={styles.colorOptions}>
              {product.colors &&
                product.colors.map((color) => (
                  <button
                    key={color.id}
                    className={`${styles.colorBtn} ${
                      selectedColor === color.name ? styles.active : ''
                    }`}
                    onClick={() => handleColorChange(color.name)}
                  >
                    {color.name}
                  </button>
                ))}
            </div>
          </div>

          {/* Size */}
          <div className={styles.sizeSelection}>
            <span className={styles.label}>Size</span>
            <div className={styles.sizeOptions}>
              {product.sizes &&
                product.sizes.map((size) => (
                  <button
                    key={size.id}
                    className={`${styles.sizeBtn} ${
                      selectedSize === size.name ? styles.active : ''
                    }`}
                    onClick={() => handleSizeChange(size.name)}
                  >
                    {size.name}
                  </button>
                ))}
            </div>
          </div>

          {/* Số lượng */}
          <div className={styles.quantitySelection}>
            <button
              className={styles.quantityBtn}
              onClick={() => handleQuantityChange(quantity - 1)}
            >
              -
            </button>
            <input
              type="number"
              min="1"
              className={styles.quantityInput}
              value={quantity}
              onChange={(e) => handleQuantityChange(Number(e.target.value))}
            />
            <button
              className={styles.quantityBtn}
              onClick={() => handleQuantityChange(quantity + 1)}
            >
              +
            </button>
          </div>

          {/* Nút thêm vào giỏ */}
          <button className={styles.addToCartBtn} onClick={handleAddToCart}>
            THÊM VÀO GIỎ
          </button>

          {/* Mô tả sản phẩm */}
          <div className={styles.productDescription}>
            <h3>Mô tả</h3>
            <p>{product.description}</p>
            <p>Chất liệu: vải nỉ da cá cao cấp</p>
            <p>Hướng dẫn bảo quản:</p>
            <ul>
              <li>Không dùng hóa chất tẩy</li>
              <li>Ủi ở nhiệt độ thích hợp</li>
              <li>Giặt ở chế độ bình thường</li>
            </ul>
          </div>
        </div>
      </div>

      {/* ========================================================
          KHỐI ĐÁNH GIÁ & BÌNH LUẬN (RATING & COMMENTS)
          ======================================================== */}
      <div id="reviews-section" className={styles.reviewsSection}>
        <h2 className={styles.reviewsTitle}>
          Đánh giá & Bình luận ({totalReviews})
        </h2>

        {/* 1. Tổng quan điểm số và phân bố sao */}
        <div className={styles.reviewSummaryContainer}>
          <div className={styles.summaryScoreBox}>
            <div className={styles.bigScore}>
              {averageRating > 0 ? averageRating.toFixed(1) : '0.0'}
            </div>
            <div className={styles.bigStars}>
              {[1, 2, 3, 4, 5].map((star) => (
                <span
                  key={star}
                  className={
                    star <= Math.round(averageRating) ? styles.starFilled : styles.starEmpty
                  }
                >
                  ★
                </span>
              ))}
            </div>
            <div className={styles.totalReviewsCount}>
              {totalReviews > 0
                ? `${totalReviews} đánh giá sản phẩm`
                : 'Chưa có đánh giá'}
            </div>
          </div>

          <div className={styles.distributionBox}>
            {[5, 4, 3, 2, 1].map((star) => (
              <div key={star} className={styles.distRow}>
                <span className={styles.distLabel}>
                  {star} <span style={{ color: '#f5a623' }}>★</span>
                </span>
                <div className={styles.distBarBg}>
                  <div
                    className={styles.distBarFill}
                    style={{ width: `${getStarPercentage(star)}%` }}
                  />
                </div>
                <span className={styles.distCount}>{getStarCount(star)}</span>
              </div>
            ))}
          </div>
        </div>

        {/* 1b. Tóm tắt đánh giá bằng Gemini AI */}
        {reviewsSummary && reviewsSummary.totalReviews > 0 && (
          <div style={{
            background: '#f0f7ff',
            border: '1px solid #bfdbfe',
            borderRadius: '10px',
            padding: '14px 18px',
            marginBottom: '20px',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
              <strong style={{ color: '#1d4ed8', fontSize: '15px' }}>✨ Tóm tắt đánh giá bằng AI (Gemini)</strong>
              <button
                type="button"
                onClick={handleAiSummarizeReviews}
                disabled={loadingAiSummary}
                style={{
                  background: loadingAiSummary ? '#93c5fd' : '#2563eb',
                  color: '#fff',
                  border: 'none',
                  borderRadius: '6px',
                  padding: '6px 14px',
                  fontSize: '13px',
                  cursor: loadingAiSummary ? 'not-allowed' : 'pointer',
                  fontWeight: 600,
                }}
              >
                {loadingAiSummary ? 'Đang tóm tắt...' : (aiReviewSummary ? 'Tóm tắt lại' : 'Tóm tắt ngay')}
              </button>
            </div>
            {aiSummaryError && (
              <p style={{ color: '#dc2626', fontSize: '13px', marginTop: '8px', marginBottom: 0 }}>{aiSummaryError}</p>
            )}
            {aiReviewSummary && (
              <div style={{ marginTop: '10px', fontSize: '14px', lineHeight: 1.6, color: '#1e293b', whiteSpace: 'pre-line' }}>
                {aiReviewSummary}
              </div>
            )}
          </div>
        )}

        {/* 2. Form gửi đánh giá và bình luận */}
        <div className={styles.reviewFormCard}>
          <h3 className={styles.reviewFormTitle}>Viết đánh giá của bạn</h3>

          {/* Thông báo trạng thái người dùng */}
          {loggedInUser ? (
            <div className={styles.authNotice}>
              Đang đánh giá với tài khoản:{' '}
              <strong>{loggedInUser.fullName}</strong> (@{loggedInUser.username})
            </div>
          ) : (
            <div className={styles.authNotice}>
              Bạn chưa đăng nhập. Bạn có thể{' '}
              <Link to="/login" className={styles.authLink}>
                Đăng nhập
              </Link>{' '}
              để gửi đánh giá chính thức, hoặc điền tên của bạn bên dưới để đánh giá ẩn danh.
            </div>
          )}

          {reviewSuccess && <div className={styles.alertSuccess}>{reviewSuccess}</div>}
          {reviewError && <div className={styles.alertError}>{reviewError}</div>}

          <form onSubmit={handleReviewSubmit}>
            {/* Chọn số sao */}
            <div className={styles.inputGroup}>
              <label className={styles.inputLabel}>
                Đánh giá số sao (từ 1 đến 5 sao): <span style={{ color: '#ef4444' }}>*</span>
              </label>
              <div className={styles.starSelectGroup}>
                {[1, 2, 3, 4, 5].map((star) => {
                  const activeStar = hoverRating || ratingInput;
                  return (
                    <button
                      type="button"
                      key={star}
                      className={styles.starBtn}
                      onClick={() => setRatingInput(star)}
                      onMouseEnter={() => setHoverRating(star)}
                      onMouseLeave={() => setHoverRating(0)}
                      title={`${star} sao - ${ratingLabels[star]}`}
                    >
                      <span
                        className={star <= activeStar ? styles.starFilled : styles.starEmpty}
                      >
                        ★
                      </span>
                    </button>
                  );
                })}
                <span className={styles.ratingLabelText}>
                  {ratingLabels[hoverRating || ratingInput]}
                </span>
              </div>
            </div>

            {/* Ô nhập tên */}
            {loggedInUser ? (
              <div className={styles.checkboxGroup}>
                <input
                  type="checkbox"
                  id="anonymousCheckbox"
                  checked={isAnonymousInput}
                  onChange={(e) => setIsAnonymousInput(e.target.checked)}
                />
                <label htmlFor="anonymousCheckbox">
                  Đánh giá ẩn danh (giấu tài khoản cá nhân)
                </label>
              </div>
            ) : (
              <div className={styles.inputGroup}>
                <label className={styles.inputLabel}>
                  Họ và tên của bạn: <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <input
                  type="text"
                  className={styles.textInput}
                  placeholder="Nhập họ tên của bạn (bắt buộc khi chưa đăng nhập)..."
                  value={userNameInput}
                  onChange={(e) => setUserNameInput(e.target.value)}
                  required
                />
              </div>
            )}

            {/* Ô nhập nội dung bình luận */}
            <div className={styles.inputGroup}>
              <label className={styles.inputLabel}>
                Nội dung đánh giá & cảm nhận: <span style={{ color: '#ef4444' }}>*</span>
              </label>
              <textarea
                className={styles.textareaInput}
                placeholder="Hãy chia sẻ nhận xét của bạn về form dáng, chất liệu, trải nghiệm sử dụng sản phẩm..."
                value={commentInput}
                onChange={(e) => setCommentInput(e.target.value)}
                required
              />
            </div>

            <button
              type="submit"
              className={styles.submitReviewBtn}
              disabled={submittingReview}
            >
              {submittingReview ? 'Đang gửi...' : 'GỬI ĐÁNH GIÁ'}
            </button>
          </form>
        </div>

        {/* 3. Danh sách các đánh giá đã có */}
        <div className={styles.reviewsList}>
          {reviewsSummary && reviewsSummary.reviews.length > 0 ? (
            reviewsSummary.reviews.map((rev) => {
              const isAnon = rev.userId == null || rev.isAnonymous;
              const displayFirstChar = rev.userName
                ? rev.userName.charAt(0).toUpperCase()
                : 'U';

              return (
                <div key={rev.id} className={styles.reviewCard}>
                  <div className={styles.reviewHeader}>
                    <div className={styles.reviewerInfo}>
                      <div
                        className={`${styles.avatarCircle} ${
                          isAnon ? styles.avatarCircleAnon : ''
                        }`}
                      >
                        {isAnon ? <FaUserSecret /> : displayFirstChar}
                      </div>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center' }}>
                          <span className={styles.reviewerName}>{rev.userName}</span>
                          {isAnon ? (
                            <span className={styles.badgeAnon}>Ẩn danh</span>
                          ) : (
                            <span className={styles.badgeMember}>Thành viên</span>
                          )}
                        </div>
                      </div>
                    </div>
                    <span className={styles.reviewDate}>{formatDate(rev.createdAt)}</span>
                  </div>

                  {/* Sao đánh giá */}
                  <div className={styles.reviewRatingStars}>
                    {[1, 2, 3, 4, 5].map((star) => (
                      <span
                        key={star}
                        className={star <= rev.rating ? styles.starFilled : styles.starEmpty}
                      >
                        ★
                      </span>
                    ))}
                  </div>

                  {/* Nội dung bình luận */}
                  <p className={styles.reviewCommentText}>{rev.comment}</p>
                </div>
              );
            })
          ) : (
            <div className={styles.noReviewsMessage}>
              Chưa có đánh giá nào cho sản phẩm này. Hãy là người đầu tiên chia sẻ cảm nhận!
            </div>
          )}
        </div>
      </div>

      {/* ========================================================
          GỢI Ý CÁ NHÂN HÓA (LỊCH SỬ MUA / LỊCH SỬ XEM / SP ĐANG XEM)
          ======================================================== */}
      {id && <RecommendedProducts currentProductId={Number(id)} limit={4} />}

      {/* ========================================================
          SẢN PHẨM TƯƠNG TỰ / CÓ THỂ BẠN CŨNG THÍCH (RECOMMEND)
          ======================================================== */}
      {relatedProducts && relatedProducts.length > 0 && (
        <div className={styles.relatedProductsSection}>
          <div className={styles.relatedTitleHeader}>
            <h2 className={styles.relatedTitle}>Sản phẩm tương tự</h2>
            <span className={styles.relatedSubtitle}>Có thể bạn cũng thích</span>
          </div>

          <div className={styles.relatedGrid}>
            {relatedProducts.map((item) => (
              <Link
                to={`/product/${item.id}`}
                key={item.id}
                className={styles.relatedCard}
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              >
                <div className={styles.relatedImageWrapper}>
                  <img
                    src={`${imageBaseUrl}${item.thumbnail}`}
                    alt={item.name}
                    className={styles.relatedImage}
                  />
                </div>
                <div className={styles.relatedInfo}>
                  {item.category?.name && (
                    <span className={styles.relatedCategoryBadge}>
                      {item.category.name}
                    </span>
                  )}
                  <h4 className={styles.relatedName}>{item.name}</h4>
                  <div className={styles.relatedPrice}>
                    {item.price.toLocaleString('vi-VN')}₫
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default ProductDetail;
