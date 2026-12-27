// Import React hooks, CSS và các ảnh banner tĩnh trong thư mục asset
import React, { useEffect, useState } from 'react';
import './Banner.css';

import ship10k from '../../asset/image/ship10k.png';
import quantay from '../../asset/image/quantay_sm.png';
import image3 from '../../asset/image/3_0a7a77ed7b9a47559470b670c990c00b.png';
import image4 from '../../asset/image/2_369e0657e5b34e04bd9c3a94372ad66b.png';

// Danh sách các ảnh banner sẽ xoay vòng hiển thị
const images = [ship10k, quantay, image3, image4];

const Banner: React.FC = () => {
  // State lưu chỉ số ảnh banner đang được hiển thị
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  // Thiết lập bộ đếm tự động chuyển ảnh banner sau mỗi 5 giây và dọn dẹp khi unmount
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentImageIndex((prevIndex) => (prevIndex + 1) % images.length);
    }, 5000); // Thay đổi ảnh sau mỗi 5 giây

    return () => clearInterval(interval);
  }, []);

  // Render section banner với ảnh nền tương ứng theo currentImageIndex
  return (
    <section
      className="banner"
      id="home"
      style={{ backgroundImage: `url(${images[currentImageIndex]})` }}
    >
      {/* Nội dung banner */}
    </section>
  );
};

export default Banner;
