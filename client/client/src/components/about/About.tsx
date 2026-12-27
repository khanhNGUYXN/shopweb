// src/components/About.tsx
// Import React hooks, Link điều hướng, axios gọi API backend và file CSS
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import './About.css';

// Interface mô tả thông tin danh mục sản phẩm trả về từ API
interface Category {
  id: number;
  name: string;
}

// Interface mô tả thông tin tối thiểu của sản phẩm lấy ảnh đại diện cho danh mục
interface Product {
  id: number;
  thumbnail: string;
  // Các trường khác nếu cần
}

// Interface mô tả dữ liệu hiển thị cho mỗi thẻ danh mục trong slider
interface AboutItem {
  image: string;
  alt: string;
  title: string;
}

const About: React.FC = () => {
  // State lưu danh sách thẻ danh mục và vị trí trang hiện tại của slider
  const [aboutItems, setAboutItems] = useState<AboutItem[]>([]);
  const [startIndex, setStartIndex] = useState(0);
  const itemsPerPage = 6;

  // Gọi API GET /categories/all rồi lần lượt gọi GET /products/category để lấy ảnh sản phẩm đầu tiên của từng danh mục
  useEffect(() => {
    // Lấy toàn bộ danh mục từ backend
    axios
      .get('http://localhost:8080/categories/all')
      .then((catResponse) => {
        // API trả về { message: "...", data: [ { id, name }, ... ] }
        const categories: Category[] = catResponse.data.data;
        // Với mỗi danh mục, gọi API lấy 1 sản phẩm đại diện (page=0, size=1)
        const promises = categories.map((cat) =>
          axios
            .get('http://localhost:8080/products/category', {
              params: { name: cat.name, page: 0, size: 1 },
            })
            .then((prodResponse) => {
              // API trả về { message: "...", data: { content: [ ... ] } }
              const pageData = prodResponse.data.data;
              const firstProduct: Product | undefined =
                pageData.content && pageData.content.length > 0
                  ? pageData.content[0]
                  : undefined;
              return {
                title: cat.name,
                alt: cat.name,
                image: firstProduct
                  ? firstProduct.thumbnail
                  : 'https://cdn.pixabay.com/photo/2024/11/11/14/34/parakeets-9190236_640.jpg', // fallback nếu không có sản phẩm
              } as AboutItem;
            })
            .catch((error) => {
              console.error(
                `Error fetching product for category ${cat.name}:`,
                error
              );
              // Nếu lỗi, vẫn trả về AboutItem với hình ảnh mặc định
              return {
                title: cat.name,
                alt: cat.name,
                image:
                  'https://cdn.pixabay.com/photo/2024/11/11/14/34/parakeets-9190236_640.jpg',
              } as AboutItem;
            })
        );

        // Chờ toàn bộ request lấy ảnh danh mục hoàn tất rồi cập nhật state
        Promise.all(promises).then((items) => {
          setAboutItems(items);
        });
      })
      .catch((error) => {
        console.error('Error fetching categories:', error);
      });
  }, []);

  // Handler chuyển sang nhóm danh mục tiếp theo trong slider
  const nextSlide = () => {
    if (startIndex + itemsPerPage < aboutItems.length) {
      setStartIndex(startIndex + itemsPerPage);
    }
  };

  // Handler quay lại nhóm danh mục trước đó trong slider
  const prevSlide = () => {
    if (startIndex - itemsPerPage >= 0) {
      setStartIndex(startIndex - itemsPerPage);
    }
  };

  // Cắt danh sách item hiển thị trên trang slider hiện tại
  const displayedItems = aboutItems.slice(startIndex, startIndex + itemsPerPage);

  // Render slider các danh mục sản phẩm kèm nút điều hướng trái/phải
  return (
    <section className="about container" id="about">
      <div className="about-slider">
        {/* Nút lùi slider */}
        <button
          className="slider-btn left"
          onClick={prevSlide}
          disabled={startIndex === 0}
        >
          &#9664;
        </button>

        {/* Danh sách các thẻ danh mục hiển thị */}
        <div className="about-items-wrapper">
          {displayedItems.map((item, index) => (
            // Bọc mỗi about-item bằng Link để chuyển hướng theo danh mục
            <Link
              to={`/danh-muc/${item.title}`}
              key={startIndex + index}
              className="about-item-link"
            >
              <div className="about-item">
                <img src={`http://localhost:8080${item.image}`} alt={item.alt} />

                <div className="about-overlay">
                  <span>{item.title}</span>
                </div>
              </div>
            </Link>
          ))}
        </div>

        {/* Nút tiến slider */}
        <button
          className="slider-btn right"
          onClick={nextSlide}
          disabled={startIndex + itemsPerPage >= aboutItems.length}
        >
          &#9654;
        </button>
      </div>
    </section>
  );
};

export default About;
